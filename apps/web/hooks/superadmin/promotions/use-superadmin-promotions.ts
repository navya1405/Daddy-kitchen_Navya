import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  AdminListGiftCardsQuery,
  Market,
} from "@repo/shared";

import {
  createSuperAdminPromoCode,
  deactivateSuperAdminPromoCode,
  getSuperAdminGiftCardDetail,
  getSuperAdminGiftCardReports,
  getSuperAdminPromoReports,
  getSuperAdminPromotionsOverview,
  issueSuperAdminComplimentaryGiftCard,
  listSuperAdminGiftCardDenominationConfigs,
  listSuperAdminGiftCards,
  listSuperAdminPromoCodes,
  updateSuperAdminGiftCardDenominationConfig,
  updateSuperAdminPromoCode,
} from "@/services/superadmin/promotions.service";

const root = (market: Market) =>
  ["superadmin", "promotions", market] as const;

export function superadminPromotionsOverviewKey(market: Market) {
  return [...root(market), "overview"] as const;
}
export function superadminPromoCodesKey(market: Market) {
  return [...root(market), "promo-codes"] as const;
}
export function superadminGiftCardsKey(
  market: Market,
  query: AdminListGiftCardsQuery,
) {
  return [...root(market), "gift-cards", query] as const;
}
export function superadminGiftCardDetailKey(market: Market, id: string) {
  return [...root(market), "gift-cards", "detail", id] as const;
}
export function superadminPromoReportsKey(market: Market) {
  return [...root(market), "reports", "promo"] as const;
}
export function superadminGiftCardReportsKey(market: Market) {
  return [...root(market), "reports", "gift-card"] as const;
}
export function superadminDenominationConfigsKey(market: Market) {
  return [...root(market), "denominations"] as const;
}

function invalidateAll(
  queryClient: ReturnType<typeof useQueryClient>,
  market: Market,
) {
  queryClient.invalidateQueries({ queryKey: root(market) });
}

export function useSuperAdminPromotionsOverview(market: Market) {
  return useQuery({
    queryKey: superadminPromotionsOverviewKey(market),
    queryFn: getSuperAdminPromotionsOverview,
  });
}

export function useSuperAdminPromoCodes(market: Market) {
  return useQuery({
    queryKey: superadminPromoCodesKey(market),
    queryFn: listSuperAdminPromoCodes,
  });
}

export function useSuperAdminGiftCards(
  market: Market,
  query: AdminListGiftCardsQuery,
) {
  return useQuery({
    queryKey: superadminGiftCardsKey(market, query),
    queryFn: () => listSuperAdminGiftCards(query),
  });
}

export function useSuperAdminGiftCardDetail(
  market: Market,
  id: string | null,
) {
  return useQuery({
    queryKey: superadminGiftCardDetailKey(market, id ?? "none"),
    queryFn: () => getSuperAdminGiftCardDetail(id as string),
    enabled: Boolean(id),
  });
}

export function useSuperAdminPromoReports(market: Market) {
  return useQuery({
    queryKey: superadminPromoReportsKey(market),
    queryFn: getSuperAdminPromoReports,
  });
}

export function useSuperAdminGiftCardReports(market: Market) {
  return useQuery({
    queryKey: superadminGiftCardReportsKey(market),
    queryFn: getSuperAdminGiftCardReports,
  });
}

export function useSuperAdminDenominationConfigs(market: Market) {
  return useQuery({
    queryKey: superadminDenominationConfigsKey(market),
    queryFn: listSuperAdminGiftCardDenominationConfigs,
  });
}

export function useCreateSuperAdminPromoCode(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSuperAdminPromoCode,
    onSuccess: () => invalidateAll(queryClient, market),
  });
}

export function useUpdateSuperAdminPromoCode(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSuperAdminPromoCode,
    onSuccess: () => invalidateAll(queryClient, market),
  });
}

export function useDeactivateSuperAdminPromoCode(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateSuperAdminPromoCode,
    onSuccess: () => invalidateAll(queryClient, market),
  });
}

export function useIssueSuperAdminComplimentaryGiftCard(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: issueSuperAdminComplimentaryGiftCard,
    onSuccess: () => invalidateAll(queryClient, market),
  });
}

export function useUpdateSuperAdminDenominationConfig(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSuperAdminGiftCardDenominationConfig,
    onSuccess: () => invalidateAll(queryClient, market),
  });
}
