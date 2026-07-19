import type {
  ApiSuccess,
  Market,
  PublicOrderCancelDto,
  PublicOrderCancelRequest,
} from "@repo/shared";

import { apiClient } from "@/lib/api/client";

const BASE_PATH = "/orders";

function marketHeaders(market: Market) {
  return {
    "x-dk-market": market,
  };
}

export async function cancelPublicPreorder({
  market,
  publicId,
  data = {},
}: {
  market: Market;
  publicId: string;
  data?: PublicOrderCancelRequest;
}): Promise<PublicOrderCancelDto> {
  const response = await apiClient.post<ApiSuccess<PublicOrderCancelDto>>(
    `${BASE_PATH}/${encodeURIComponent(publicId)}/cancel`,
    data,
    { headers: marketHeaders(market) },
  );

  return response.data.data;
}
