import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  ConfirmUploadRequest,
  Market,
  MediaAssetDto,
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
