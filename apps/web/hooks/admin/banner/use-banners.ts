import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  createAdminBanner,
  deleteAdminBanner,
  getAdminBanners,
  updateAdminBanner,
} from "@/services/admin/banner.service";

export function adminBannersKey(market: Market) {
  return ["admin", "banners", market] as const;
}

export function useAdminBanners(market: Market) {
  return useQuery({
    queryKey: adminBannersKey(market),
    queryFn: () => getAdminBanners(),
  });
}

export function useCreateAdminBanner(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminBanner,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminBannersKey(market) });
    },
  });
}

export function useUpdateAdminBanner(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminBanner,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminBannersKey(market) });
    },
  });
}

export function useDeleteAdminBanner(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAdminBanner,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminBannersKey(market) });
    },
  });
}
