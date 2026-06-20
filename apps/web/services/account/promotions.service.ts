import type {
  ApiSuccess,
  CustomerGiftCardListDto,
  CustomerPromoCodeListDto,
  Market,
} from "@repo/shared";

import { apiClient } from "@/lib/api/client";

function marketHeaders(market: Market) {
  return {
    "x-dk-market": market,
  };
}

export async function listAccountPromoCodes(
  market: Market,
): Promise<CustomerPromoCodeListDto> {
  const response = await apiClient.get<ApiSuccess<CustomerPromoCodeListDto>>(
    "/account/promo-codes",
    { headers: marketHeaders(market) },
  );

  return response.data.data;
}

export async function listAccountGiftCards(
  market: Market,
): Promise<CustomerGiftCardListDto> {
  const response = await apiClient.get<ApiSuccess<CustomerGiftCardListDto>>(
    "/account/gift-cards",
    { headers: marketHeaders(market) },
  );

  return response.data.data;
}
