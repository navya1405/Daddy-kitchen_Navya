import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  getAdminBrands,
  updateAdminBrand,
} from "@/services/admin/brand.service";

export function adminBrandsKey(market: Market) {
  return ["admin", "brands", market] as const;
}

export function useAdminBrands(market: Market) {
  return useQuery({
    queryKey: adminBrandsKey(market),
    queryFn: getAdminBrands,
  });
}

export function useUpdateAdminBrand(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAdminBrand,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminBrandsKey(market) });
    },
  });
}
