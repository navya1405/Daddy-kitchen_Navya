import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  GiftCardPurchaseIntentDto,
  GiftCardPurchaseRequest,
  Market,
} from "@repo/shared";

import {
  listAccountGiftCards,
  listAccountPromoCodes,
  purchaseAccountGiftCard,
} from "@/services/account/promotions.service";

export function accountPromoCodesKey(market: Market) {
  return ["account", "promo-codes", market] as const;
}

export function accountGiftCardsKey(market: Market) {
  return ["account", "gift-cards", market] as const;
}

export function useAccountPromoCodes(options: {
  market: Market;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: accountPromoCodesKey(options.market),
    queryFn: () => listAccountPromoCodes(options.market),
    enabled: options.enabled ?? true,
    staleTime: 60_000,
  });
}

export function useAccountGiftCards(options: {
  market: Market;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: accountGiftCardsKey(options.market),
    queryFn: () => listAccountGiftCards(options.market),
    enabled: options.enabled ?? true,
    staleTime: 60_000,
  });
}

export function usePurchaseGiftCard(market: Market) {
  const queryClient = useQueryClient();

  return useMutation<
    GiftCardPurchaseIntentDto,
    Error,
    { body: GiftCardPurchaseRequest; idempotencyKey: string }
  >({
    mutationFn: ({ body, idempotencyKey }) =>
      purchaseAccountGiftCard({ market, body, idempotencyKey }),
    onSuccess: () => {
      // The recipient's card materialises on webhook fulfilment; refresh the
      // buyer's own list in case they bought for themselves.
      queryClient.invalidateQueries({ queryKey: accountGiftCardsKey(market) });
    },
  });
}
