import { useQuery } from "@tanstack/react-query";

import type { Market, SuperAdminAuditLogQuery } from "@repo/shared";

import {
  getAuditLog,
  getRecentAuditLog,
} from "@/services/superadmin/audit-log.service";

// `market` only scopes the query cache key — the API resolves the country from
// the request context (single-market deployment).
const root = (market: Market) => ["superadmin", "audit-log", market] as const;

export function useRecentAuditLog(market: Market) {
  return useQuery({
    queryKey: [...root(market), "recent"],
    queryFn: getRecentAuditLog,
  });
}

export function useAuditLog(market: Market, query: SuperAdminAuditLogQuery) {
  return useQuery({
    queryKey: [...root(market), "list", query],
    queryFn: () => getAuditLog(query),
    placeholderData: (previous) => previous,
  });
}
