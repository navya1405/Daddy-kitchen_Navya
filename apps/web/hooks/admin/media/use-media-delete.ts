import { useMutation } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  deleteAdminMediaAsset,
  deleteAdminMediaAssetByUrl,
} from "@/services/admin/media.service";

export function useDeleteAdminMediaAsset(market: Market) {
  return useMutation({
    mutationFn: (id: string) => deleteAdminMediaAsset({ market, id }),
  });
}

export function useDeleteAdminMediaAssetByUrl(market: Market) {
  return useMutation({
    mutationFn: (cdnUrl: string) =>
      deleteAdminMediaAssetByUrl({ market, data: { cdnUrl } }),
  });
}
