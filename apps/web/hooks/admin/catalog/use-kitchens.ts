import { useQuery } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import { getAdminKitchens } from "@/services/admin/catalog.service";

export function adminKitchensKey(market: Market) {
  return ["admin", "kitchens", market] as const;
}

export function useAdminKitchens(market: Market) {
  return useQuery({
    queryKey: adminKitchensKey(market),
    queryFn: getAdminKitchens,
  });
}
