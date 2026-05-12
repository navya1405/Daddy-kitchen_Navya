import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  ConfirmUploadRequest,
  DeleteMediaByUrlRequest,
  Market,
  MediaAssetDto,
  MediaDownloadResponse,
  PresignedUploadRequest,
  PresignedUploadResponse,
} from "@repo/shared";

const MEDIA_PATH = "/admin/media";

function marketHeaders(market: Market) {
  return {
    "x-dk-market": market,
  };
}

export async function createAdminPresignedMediaUpload({
  market,
  data,
}: {
  market: Market;
  data: PresignedUploadRequest;
}): Promise<PresignedUploadResponse> {
  const response = await apiClient.post<ApiSuccess<PresignedUploadResponse>>(
    `${MEDIA_PATH}/presigned-upload`,
    data,
    {
      headers: marketHeaders(market),
    },
  );

  return response.data.data;
}

export async function confirmAdminMediaUpload({
  market,
  data,
}: {
  market: Market;
  data: ConfirmUploadRequest;
}): Promise<MediaAssetDto> {
  const response = await apiClient.post<ApiSuccess<MediaAssetDto>>(
    `${MEDIA_PATH}/confirm`,
    data,
    {
      headers: marketHeaders(market),
    },
  );

  return response.data.data;
}

export async function deleteAdminMediaAsset({
  market,
  id,
}: {
  market: Market;
  id: string;
}): Promise<boolean> {
  await apiClient.delete(`${MEDIA_PATH}/${id}`, {
    headers: marketHeaders(market),
  });

  return true;
}

export async function deleteAdminMediaAssetByUrl({
  market,
  data,
}: {
  market: Market;
  data: DeleteMediaByUrlRequest;
}): Promise<boolean> {
  await apiClient.delete(`${MEDIA_PATH}/by-url`, {
    data,
    headers: marketHeaders(market),
  });

  return true;
}

export async function getAdminMediaDownload({
  market,
  key,
}: {
  market: Market;
  key: string;
}): Promise<MediaDownloadResponse> {
  const response = await apiClient.get<ApiSuccess<MediaDownloadResponse>>(
    `${MEDIA_PATH}/download`,
    {
      headers: marketHeaders(market),
      params: { key },
    },
  );

  return response.data.data;
}
