"use client";

import { useState } from "react";

import type { Market, MediaAssetDto, MediaTarget } from "@repo/shared";

import {
  confirmAdminMediaUpload,
  createAdminPresignedMediaUpload,
} from "@/services/admin/media.service";

type UploadArgs = {
  entityId?: string;
};

export function useMediaUpload(target: MediaTarget, market: Market) {
  const [asset, setAsset] = useState<MediaAssetDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  async function upload(file: File, args: UploadArgs = {}) {
    setError(null);
    setIsUploading(true);
    setProgress(0);

    try {
      const presignedUpload = await createAdminPresignedMediaUpload({
        market,
        data: {
          fileName: file.name,
          mimeType: file.type,
          target,
          entityId: args.entityId,
        },
      });

      await uploadFileToStorage(
        presignedUpload.uploadUrl,
        file,
        file.type,
        setProgress,
      );

      const confirmedAsset = await confirmAdminMediaUpload({
        market,
        data: {
          objectKey: presignedUpload.objectKey,
        },
      });

      setAsset(confirmedAsset);
      setProgress(100);

      return confirmedAsset;
    } catch (uploadError) {
      setProgress(0);
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Image upload failed.",
      );
      throw uploadError;
    } finally {
      setIsUploading(false);
    }
  }

  function reset() {
    setAsset(null);
    setError(null);
    setIsUploading(false);
    setProgress(0);
  }

  function clearError() {
    setError(null);
  }

  return {
    upload,
    isUploading,
    progress,
    error,
    asset,
    reset,
    clearError,
  };
}

async function uploadFileToStorage(
  uploadUrl: string,
  file: File,
  mimeType: string,
  onProgress: (value: number) => void,
) {
  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();

    request.upload.addEventListener("progress", (event) => {
      if (!event.lengthComputable || event.total === 0) {
        return;
      }

      onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    });

    request.addEventListener("load", () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
        return;
      }

      reject(new Error("Storage upload failed."));
    });

    request.addEventListener("error", () => {
      reject(new Error("Storage upload failed."));
    });

    request.open("PUT", uploadUrl);

    if (mimeType) {
      request.setRequestHeader("Content-Type", mimeType);
    }

    request.send(file);
  });
}
