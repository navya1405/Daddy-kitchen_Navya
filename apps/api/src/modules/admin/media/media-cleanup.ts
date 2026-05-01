import { readEnv } from "@repo/config";
import { prisma } from "@repo/db";

import { deleteObject } from "@/lib/s3.js";
import { logger } from "@/lib/logger.js";

const STALE_MEDIA_RETENTION_MS = 24 * 60 * 60 * 1000;

type CleanupResult = {
  skipped: boolean;
  scanned: number;
  deleted: number;
};

export async function cleanupStaleMediaUploads(
  now = new Date(),
): Promise<CleanupResult> {
  const env = readEnv();

  if (!env.AWS_S3_BUCKET) {
    logger.debug(
      { event: "media.cleanup.skipped", reason: "bucket_unconfigured" },
      "media.cleanup.skipped",
    );

    return { skipped: true, scanned: 0, deleted: 0 };
  }

  const cutoff = new Date(now.getTime() - STALE_MEDIA_RETENTION_MS);
  const staleAssets = await prisma.mediaAsset.findMany({
    where: {
      uploadedAt: null,
      createdAt: { lt: cutoff },
    },
    select: {
      id: true,
      objectKey: true,
    },
    orderBy: { createdAt: "asc" },
  });

  if (staleAssets.length === 0) {
    logger.debug(
      { event: "media.cleanup.completed", scanned: 0, deleted: 0 },
      "media.cleanup.completed",
    );

    return { skipped: false, scanned: 0, deleted: 0 };
  }

  let deleted = 0;

  for (const asset of staleAssets) {
    try {
      await deleteObject(env.AWS_S3_BUCKET, asset.objectKey);
      await prisma.mediaAsset.delete({ where: { id: asset.id } });
      deleted += 1;
    } catch (error) {
      logger.error(
        {
          event: "media.cleanup.asset_failed",
          mediaAssetId: asset.id,
          objectKey: asset.objectKey,
          err: error,
        },
        "media.cleanup.asset_failed",
      );
    }
  }

  logger.info(
    {
      event: "media.cleanup.completed",
      scanned: staleAssets.length,
      deleted,
    },
    "media.cleanup.completed",
  );

  return {
    skipped: false,
    scanned: staleAssets.length,
    deleted,
  };
}

export function runStaleMediaCleanupJob() {
  void cleanupStaleMediaUploads().catch((error) => {
    logger.error(
      {
        event: "media.cleanup.failed",
        err: error,
      },
      "media.cleanup.failed",
    );
  });
}
