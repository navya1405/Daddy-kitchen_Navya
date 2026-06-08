import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  createAdminPromoCode,
  deactivateAdminPromoCode,
  listAdminPromoCodes,
  updateAdminPromoCode,
} from "@/services/admin/promotions.service";

export function adminPromoCodesKey(market: Market) {
  return ["admin", "promo-codes", market] as const;
}

export function useAdminPromoCodes(market: Market) {
  return useQuery({
    queryKey: adminPromoCodesKey(market),
    queryFn: listAdminPromoCodes,
  });
}

export function useCreateAdminPromoCode(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminPromoCode,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminPromoCodesKey(market) });
    },
  });
}

export function useUpdateAdminPromoCode(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminPromoCode,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminPromoCodesKey(market) });
    },
  });
}

export function useDeactivateAdminPromoCode(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateAdminPromoCode,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminPromoCodesKey(market) });
    },
  });
}
