import type {
  ApiSuccess,
  CustomerGiftCardListDto,
  CustomerPromoCodeListDto,
  GiftCardDenominationsDto,
  GiftCardPurchaseIntentDto,
  GiftCardPurchaseRequest,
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

export async function getAccountGiftCardDenominations(
  market: Market,
): Promise<GiftCardDenominationsDto> {
  const response = await apiClient.get<ApiSuccess<GiftCardDenominationsDto>>(
    "/account/gift-cards/denominations",
    { headers: marketHeaders(market) },
  );

  return response.data.data;
}

export async function purchaseAccountGiftCard(options: {
  market: Market;
  body: GiftCardPurchaseRequest;
  idempotencyKey: string;
}): Promise<GiftCardPurchaseIntentDto> {
  const response = await apiClient.post<ApiSuccess<GiftCardPurchaseIntentDto>>(
    "/account/gift-cards/purchase",
    options.body,
    {
      headers: {
        ...marketHeaders(options.market),
        "Idempotency-Key": options.idempotencyKey,
      },
    },
  );

  return response.data.data;
}
