import type {
  ConfirmUploadRequest,
  DeleteMediaByUrlRequest,
  MediaDownloadQuery,
  PresignedUploadRequest,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
  requireValidatedQuery,
  readRequestMarket,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  confirmAdminMediaUpload,
  createAdminPresignedUpload,
  deleteAdminMediaAsset,
  deleteAdminMediaAssetByUrl,
  getAdminMediaDownload,
} from "@/modules/admin/media/media.service.js";
import type { MediaAssetIdParams } from "@/modules/admin/media/media.schemas.js";

export async function createAdminPresignedUploadController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<PresignedUploadRequest>(req);

  return sendSuccess(
    res,
    await createAdminPresignedUpload(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
    { statusCode: 201 },
  );
}

export async function confirmAdminMediaUploadController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<ConfirmUploadRequest>(req);

  return sendSuccess(
    res,
    await confirmAdminMediaUpload(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
  );
}

export async function deleteAdminMediaAssetController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<MediaAssetIdParams>(req);

  return sendSuccess(
    res,
    await deleteAdminMediaAsset(
      requireAuthorization(req),
      readRequestMarket(req),
      params.id,
    ),
  );
}

export async function deleteAdminMediaAssetByUrlController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<DeleteMediaByUrlRequest>(req);

  return sendSuccess(
    res,
    await deleteAdminMediaAssetByUrl(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
  );
}

export async function getAdminMediaDownloadController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<MediaDownloadQuery>(req);

  return sendSuccess(
    res,
    await getAdminMediaDownload(
      requireAuthorization(req),
      readRequestMarket(req),
      query,
    ),
  );
}
