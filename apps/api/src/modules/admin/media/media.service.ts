import { readEnv } from "@repo/config";
import { prisma, type Market } from "@repo/db";
import {
  mediaTargetMaxSize,
  mediaTargetMimeTypes,
  publicMediaTargets,
  type ConfirmUploadRequest,
  type DeleteMediaByUrlRequest,
  type MediaAssetDto,
  type MediaDownloadQuery,
  type MediaDownloadResponse,
  type MediaTarget,
  type PresignedUploadRequest,
} from "@repo/shared";
import { randomUUID } from "node:crypto";
import { extname } from "node:path";

import { ConflictError } from "@/errors/conflict-error.js";
import { ExternalServiceError } from "@/errors/external-service-error.js";
import { ForbiddenError } from "@/errors/forbidden-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import {
  createPresignedPutUrl,
  createSignedCloudFrontUrl,
  deleteObject,
  headObject,
} from "@/lib/s3.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

const PRESIGNED_UPLOAD_TTL_SECONDS = 300;
const PRIVATE_DOWNLOAD_TTL_SECONDS = 60;

type PresignedUploadResult = {
  uploadUrl: string;
  objectKey: string;
  cdnUrl: string;
  expiresInSeconds: number;
  maxSizeBytes: number;
};

export async function createAdminPresignedUpload(
  authorization: AuthorizationContext,
  market: Market,
  input: PresignedUploadRequest,
): Promise<PresignedUploadResult> {
  const { bucket, cdnBaseUrl } = requireMediaStorageConfig();
  const mimeType = normalizeMimeType(input.mimeType);
  const isPublic = isPublicMediaTarget(input.target);
  const entityId = input.entityId;

  if (!mediaTargetMimeTypes[input.target].includes(mimeType)) {
    throw new ValidationError(
      "MIME type is not allowed for this media target.",
      [{ target: input.target, mimeType }],
      "MEDIA_MIME_TYPE_INVALID",
    );
  }

  if (isPublic) {
    if (!entityId) {
      throw new ValidationError(
        "entityId is required for public media uploads.",
        [{ target: input.target }],
        "MEDIA_ENTITY_REQUIRED",
      );
    }

    await requireAccessibleEntity(authorization, input.target, entityId);
  }

  const maxSizeBytes = mediaTargetMaxSize[input.target];
  const objectKey = buildObjectKey({
    market,
    target: input.target,
    entityId,
    fileName: input.fileName,
    mimeType,
  });
  const cdnUrl = buildCdnUrl(cdnBaseUrl, objectKey);
  const uploadUrl = await createPresignedPutUrl(
    bucket,
    objectKey,
    mimeType,
    maxSizeBytes,
    PRESIGNED_UPLOAD_TTL_SECONDS,
  );

  await prisma.mediaAsset.create({
    data: {
      market,
      target: input.target,
      entityId: isPublic ? entityId : null,
      objectKey,
      cdnUrl,
      fileName: input.fileName,
      mimeType,
      isPublic,
      uploadedByUserId: authorization.user.id,
    },
  });

  return {
    uploadUrl,
    objectKey,
    cdnUrl,
    expiresInSeconds: PRESIGNED_UPLOAD_TTL_SECONDS,
    maxSizeBytes,
  };
}

export async function confirmAdminMediaUpload(
  authorization: AuthorizationContext,
  market: Market,
  input: ConfirmUploadRequest,
): Promise<MediaAssetDto> {
  const { bucket } = requireMediaStorageConfig();

  const mediaAsset = await prisma.mediaAsset.findUnique({
    where: { objectKey: input.objectKey },
  });

  if (!mediaAsset || mediaAsset.market !== market) {
    throw new NotFoundError("Media asset not found.");
  }

  await requireAccessibleMediaAsset(authorization, mediaAsset);

  const objectMetadata = await headObject(bucket, mediaAsset.objectKey);

  if (!objectMetadata) {
    throw new ConflictError("Uploaded object was not found in storage.");
  }

  const maxSizeBytes = mediaTargetMaxSize[mediaAsset.target as MediaTarget];
  const uploadedMimeType = objectMetadata.contentType
    ? normalizeMimeType(objectMetadata.contentType)
    : null;

  if (
    objectMetadata.contentLength !== null &&
    objectMetadata.contentLength > maxSizeBytes
  ) {
    await deleteObject(bucket, mediaAsset.objectKey);

    throw new ValidationError(
      "Uploaded file exceeds the allowed size for this media target.",
      [
        {
          target: mediaAsset.target,
          maxSizeBytes,
          sizeBytes: objectMetadata.contentLength,
        },
      ],
      "MEDIA_FILE_TOO_LARGE",
    );
  }

  if (
    uploadedMimeType &&
    !mediaTargetMimeTypes[mediaAsset.target as MediaTarget].includes(
      uploadedMimeType,
    )
  ) {
    await deleteObject(bucket, mediaAsset.objectKey);

    throw new ValidationError(
      "Uploaded MIME type is not allowed for this media target.",
      [
        {
          target: mediaAsset.target,
          mimeType: uploadedMimeType,
        },
      ],
      "MEDIA_MIME_TYPE_INVALID",
    );
  }

  const updatedMediaAsset = await prisma.mediaAsset.update({
    where: { id: mediaAsset.id },
    data: {
      uploadedAt: mediaAsset.uploadedAt ?? new Date(),
      sizeBytes: objectMetadata.contentLength ?? mediaAsset.sizeBytes,
      mimeType: uploadedMimeType ?? mediaAsset.mimeType,
    },
  });

  return toMediaAssetDto(updatedMediaAsset);
}

export async function deleteAdminMediaAsset(
  authorization: AuthorizationContext,
  market: Market,
  id: string,
): Promise<{ success: true }> {
  const bucket = requireMediaBucketConfig();

  const mediaAsset = await prisma.mediaAsset.findUnique({
    where: { id },
  });

  if (!mediaAsset || mediaAsset.market !== market) {
    throw new NotFoundError("Media asset not found.");
  }

  await requireAccessibleMediaAsset(authorization, mediaAsset);
  await deleteObject(bucket, mediaAsset.objectKey);
  await prisma.mediaAsset.delete({ where: { id: mediaAsset.id } });

  return { success: true };
}

export async function deleteAdminMediaAssetByUrl(
  authorization: AuthorizationContext,
  market: Market,
  input: DeleteMediaByUrlRequest,
): Promise<{ success: true }> {
  const bucket = requireMediaBucketConfig();

  const mediaAsset = await prisma.mediaAsset.findFirst({
    where: { cdnUrl: input.cdnUrl },
  });

  if (!mediaAsset || mediaAsset.market !== market) {
    throw new NotFoundError("Media asset not found.");
  }

  await requireAccessibleMediaAsset(authorization, mediaAsset);
  await deleteObject(bucket, mediaAsset.objectKey);
  await prisma.mediaAsset.delete({ where: { id: mediaAsset.id } });

  return { success: true };
}

export async function getAdminMediaDownload(
  authorization: AuthorizationContext,
  market: Market,
  input: MediaDownloadQuery,
): Promise<MediaDownloadResponse> {
  const mediaAsset = await prisma.mediaAsset.findUnique({
    where: { objectKey: input.key },
  });

  if (!mediaAsset || mediaAsset.market !== market) {
    throw new NotFoundError("Media asset not found.");
  }

  await requireAccessibleMediaAsset(authorization, mediaAsset);

  if (mediaAsset.isPublic) {
    throw new ValidationError(
      "Public media assets do not require a signed download URL.",
      [{ key: mediaAsset.objectKey }],
      "MEDIA_DOWNLOAD_NOT_REQUIRED",
    );
  }

  const { cdnBaseUrl, cloudFrontKeyPairId, cloudFrontPrivateKey } =
    requirePrivateDownloadConfig();

  return {
    downloadUrl: createSignedCloudFrontUrl(
      buildCdnUrl(cdnBaseUrl, mediaAsset.objectKey),
      cloudFrontKeyPairId,
      cloudFrontPrivateKey,
      PRIVATE_DOWNLOAD_TTL_SECONDS,
    ),
    expiresInSeconds: PRIVATE_DOWNLOAD_TTL_SECONDS,
  };
}

function requirePrivateDownloadConfig() {
  const env = readEnv();

  if (!env.CDN_BASE_URL) {
    throw new ExternalServiceError(
      "CDN base URL is not configured for this environment.",
      [{ field: "CDN_BASE_URL" }],
      "MEDIA_CDN_UNAVAILABLE",
    );
  }

  if (!env.CF_KEY_PAIR_ID || !env.CF_PRIVATE_KEY) {
    throw new ExternalServiceError(
      "CloudFront signing is not configured for private media downloads.",
      [{ field: "CF_KEY_PAIR_ID" }, { field: "CF_PRIVATE_KEY" }],
      "MEDIA_CDN_SIGNING_UNAVAILABLE",
    );
  }

  if (isPemKey(env.CF_KEY_PAIR_ID)) {
    throw new ExternalServiceError(
      "CF_KEY_PAIR_ID must be the CloudFront public key ID, not the public key PEM.",
      [{ field: "CF_KEY_PAIR_ID" }],
      "MEDIA_CDN_SIGNING_INVALID",
    );
  }

  return {
    cdnBaseUrl: env.CDN_BASE_URL,
    cloudFrontKeyPairId: env.CF_KEY_PAIR_ID,
    cloudFrontPrivateKey: env.CF_PRIVATE_KEY,
  };
}

function isPemKey(value: string) {
  return value.includes("-----BEGIN ") || value.includes("-----END ");
}

function requireMediaBucketConfig() {
  const env = readEnv();

  if (!env.AWS_S3_BUCKET) {
    throw new ExternalServiceError(
      "Media storage is not configured for this environment.",
      [{ field: "AWS_S3_BUCKET" }],
      "MEDIA_STORAGE_UNAVAILABLE",
    );
  }

  return env.AWS_S3_BUCKET;
}

function requireMediaStorageConfig() {
  const bucket = requireMediaBucketConfig();
  const env = readEnv();

  if (!env.CDN_BASE_URL) {
    throw new ExternalServiceError(
      "CDN base URL is not configured for this environment.",
      [{ field: "CDN_BASE_URL" }],
      "MEDIA_CDN_UNAVAILABLE",
    );
  }

  return {
    bucket,
    cdnBaseUrl: env.CDN_BASE_URL,
  };
}

async function requireAccessibleMediaAsset(
  authorization: AuthorizationContext,
  mediaAsset: {
    target: string;
    entityId: string | null;
    uploadedByUserId: string | null;
  },
) {
  if (mediaAsset.uploadedByUserId === authorization.user.id) {
    return;
  }

  const target = mediaAsset.target as MediaTarget;

  if (mediaAsset.entityId && isPublicMediaTarget(target)) {
    await requireAccessibleEntity(authorization, target, mediaAsset.entityId);
    return;
  }

  throw new NotFoundError("Media asset not found.");
}

async function requireAccessibleEntity(
  authorization: AuthorizationContext,
  target: MediaTarget,
  entityId: string,
) {
  const outletIds = getAccessibleOutletIds(authorization);

  const entity = await findAccessibleEntity(target, entityId, outletIds);

  if (!entity) {
    throw new NotFoundError(getInaccessibleEntityMessage(target));
  }
}

async function findAccessibleEntity(
  target: MediaTarget,
  entityId: string,
  outletIds: string[],
) {
  switch (target) {
    case "menu_item_image":
      return prisma.menuItem.findFirst({
        where: {
          id: entityId,
          kitchen: { outletId: { in: outletIds } },
        },
        select: { id: true },
      });
    case "brand_logo":
      return prisma.brand.findFirst({
        where: {
          id: entityId,
          kitchens: { some: { outletId: { in: outletIds } } },
        },
        select: { id: true },
      });
    case "banner":
    case "banner_mobile":
      return prisma.outletBanner.findFirst({
        where: {
          id: entityId,
          outletId: { in: outletIds },
        },
        select: { id: true },
      });
    case "offer":
      return prisma.outletOffer.findFirst({
        where: {
          id: entityId,
          outletId: { in: outletIds },
        },
        select: { id: true },
      });
    case "review_photo":
      return prisma.customerFeedback.findFirst({
        where: {
          id: entityId,
          outletId: { in: outletIds },
        },
        select: { id: true },
      });
    default:
      return null;
  }
}

function getAccessibleOutletIds(authorization: AuthorizationContext) {
  const outletIds = authorization.accessibleOutlets.map((outlet) => outlet.id);

  if (outletIds.length === 0) {
    throw new ForbiddenError(
      "No outlet is accessible to the current admin user.",
    );
  }

  return outletIds;
}

function getInaccessibleEntityMessage(target: MediaTarget) {
  switch (target) {
    case "menu_item_image":
      return "Menu item not found for this outlet.";
    case "brand_logo":
      return "Brand not found for this outlet.";
    case "banner":
    case "banner_mobile":
      return "Banner not found for this outlet.";
    case "offer":
      return "Offer not found for this outlet.";
    case "review_photo":
      return "Review not found for this outlet.";
    default:
      return "Media target entity not found for this outlet.";
  }
}

function buildObjectKey(input: {
  market: Market;
  target: MediaTarget;
  entityId?: string;
  fileName: string;
  mimeType: string;
}) {
  const extension = resolveFileExtension(input.fileName, input.mimeType);
  const isPublic = isPublicMediaTarget(input.target);

  return [
    input.market.toLowerCase(),
    isPublic ? "public" : "private",
    toMediaTargetSlug(input.target),
    isPublic ? input.entityId : getUtcDateSegment(),
    `${randomUUID()}.${extension}`,
  ].join("/");
}

function buildCdnUrl(cdnBaseUrl: string, objectKey: string) {
  return new URL(objectKey, `${cdnBaseUrl.replace(/\/+$/, "")}/`).toString();
}

function toMediaTargetSlug(target: MediaTarget) {
  return target.replaceAll("_", "-");
}

function isPublicMediaTarget(
  target: MediaTarget,
): target is (typeof publicMediaTargets)[number] {
  return (publicMediaTargets as readonly string[]).includes(target);
}

function getUtcDateSegment() {
  return new Date().toISOString().slice(0, 10);
}

function normalizeMimeType(mimeType: string) {
  return mimeType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
}

function resolveFileExtension(fileName: string, mimeType: string) {
  const existingExtension = extname(fileName)
    .replace(/^\./, "")
    .trim()
    .toLowerCase();

  if (existingExtension.length > 0) {
    return existingExtension;
  }

  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/svg+xml":
      return "svg";
    case "text/csv":
      return "csv";
    case "application/pdf":
      return "pdf";
    default:
      throw new ValidationError(
        "File extension could not be resolved for this media upload.",
        [{ mimeType }],
        "MEDIA_EXTENSION_UNRESOLVED",
      );
  }
}

function toMediaAssetDto(mediaAsset: {
  id: string;
  market: Market;
  target: string;
  entityId: string | null;
  objectKey: string;
  cdnUrl: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number | null;
  isPublic: boolean;
  uploadedAt: Date | null;
  createdAt: Date;
}) {
  return {
    id: mediaAsset.id,
    market: mediaAsset.market,
    target: mediaAsset.target as MediaTarget,
    entityId: mediaAsset.entityId,
    objectKey: mediaAsset.objectKey,
    cdnUrl: mediaAsset.cdnUrl,
    fileName: mediaAsset.fileName,
    mimeType: mediaAsset.mimeType,
    sizeBytes: mediaAsset.sizeBytes,
    isPublic: mediaAsset.isPublic,
    uploadedAt: mediaAsset.uploadedAt?.toISOString() ?? null,
    createdAt: mediaAsset.createdAt.toISOString(),
  } satisfies MediaAssetDto;
}
