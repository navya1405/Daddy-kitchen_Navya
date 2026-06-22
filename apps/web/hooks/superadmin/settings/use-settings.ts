import { useQuery } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import { getPlatformConfig } from "@/services/superadmin/settings.service";

// `market` only scopes the query cache key — the API resolves the country from
// the request context (single-market deployment).
export function superadminConfigKey(market: Market) {
  return ["superadmin", "settings", "config", market] as const;
}

export function usePlatformConfig(market: Market) {
  return useQuery({
    queryKey: superadminConfigKey(market),
    queryFn: getPlatformConfig,
  });
}
