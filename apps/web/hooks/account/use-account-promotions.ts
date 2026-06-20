import { useQuery } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  listAccountGiftCards,
  listAccountPromoCodes,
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
