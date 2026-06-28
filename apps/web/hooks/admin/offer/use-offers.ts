import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  createAdminOffer,
  deleteAdminOffer,
  getAdminOffers,
  updateAdminOffer,
} from "@/services/admin/offer.service";

export function adminOffersKey(market: Market) {
  return ["admin", "offers", market] as const;
}

export function useAdminOffers(market: Market) {
  return useQuery({
    queryKey: adminOffersKey(market),
    queryFn: () => getAdminOffers(),
  });
}

export function useCreateAdminOffer(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminOffer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminOffersKey(market) });
    },
  });
}

export function useUpdateAdminOffer(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminOffer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminOffersKey(market) });
    },
  });
}

export function useDeleteAdminOffer(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAdminOffer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminOffersKey(market) });
    },
  });
}
