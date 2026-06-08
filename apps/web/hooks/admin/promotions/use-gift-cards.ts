import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AdminListGiftCardsQuery, Market } from "@repo/shared";

import {
  getAdminGiftCardDetail,
  issueAdminComplimentaryGiftCard,
  listAdminGiftCards,
} from "@/services/admin/promotions.service";

export function adminGiftCardsKey(
  market: Market,
  query: AdminListGiftCardsQuery,
) {
  return ["admin", "gift-cards", market, query] as const;
}

export function adminGiftCardDetailKey(market: Market, id: string) {
  return ["admin", "gift-cards", market, "detail", id] as const;
}

export function useAdminGiftCards(
  market: Market,
  query: AdminListGiftCardsQuery,
) {
  return useQuery({
    queryKey: adminGiftCardsKey(market, query),
    queryFn: () => listAdminGiftCards(query),
  });
}

export function useAdminGiftCardDetail(
  market: Market,
  id: string | null,
) {
  return useQuery({
    queryKey: adminGiftCardDetailKey(market, id ?? "none"),
    queryFn: () => getAdminGiftCardDetail(id as string),
    enabled: Boolean(id),
  });
}

export function useIssueAdminComplimentaryGiftCard(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: issueAdminComplimentaryGiftCard,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin", "gift-cards", market],
      });
    },
  });
}
