import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  createSuperAdminClubOffer,
  deactivateSuperAdminClubOffer,
  listSuperAdminClubOffers,
  updateSuperAdminClubOffer,
} from "@/services/superadmin/club.service";

const root = (market: Market) => ["superadmin", "club", market] as const;

export function superadminClubOffersKey(market: Market) {
  return [...root(market), "offers"] as const;
}

function invalidateAll(
  queryClient: ReturnType<typeof useQueryClient>,
  market: Market,
) {
  queryClient.invalidateQueries({ queryKey: root(market) });
}

export function useSuperAdminClubOffers(market: Market) {
  return useQuery({
    queryKey: superadminClubOffersKey(market),
    queryFn: listSuperAdminClubOffers,
  });
}

export function useCreateSuperAdminClubOffer(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSuperAdminClubOffer,
    onSuccess: () => invalidateAll(queryClient, market),
  });
}

export function useUpdateSuperAdminClubOffer(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSuperAdminClubOffer,
    onSuccess: () => invalidateAll(queryClient, market),
  });
}

export function useDeactivateSuperAdminClubOffer(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateSuperAdminClubOffer,
    onSuccess: () => invalidateAll(queryClient, market),
  });
}
