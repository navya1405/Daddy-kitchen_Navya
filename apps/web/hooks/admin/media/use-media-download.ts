import { useMutation } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import { getAdminMediaDownload } from "@/services/admin/media.service";

export function useAdminMediaDownload(market: Market) {
  return useMutation({
    mutationFn: (key: string) => getAdminMediaDownload({ market, key }),
  });
}
