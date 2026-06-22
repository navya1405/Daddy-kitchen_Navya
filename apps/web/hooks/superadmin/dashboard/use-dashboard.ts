import { useQuery } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  getDashboardAlerts,
  getDashboardKpis,
  getDashboardRevenueTrend,
  getDashboardTopLocations,
} from "@/services/superadmin/dashboard.service";

// `market` only scopes the query cache key — the API resolves the country from
// the request context (single-market deployment).
const root = (market: Market) => ["superadmin", "dashboard", market] as const;

export function useSuperAdminDashboardKpis(market: Market) {
  return useQuery({
    queryKey: [...root(market), "kpis"],
    queryFn: getDashboardKpis,
  });
}

export function useSuperAdminDashboardTopLocations(market: Market) {
  return useQuery({
    queryKey: [...root(market), "top-locations"],
    queryFn: getDashboardTopLocations,
  });
}

export function useSuperAdminDashboardAlerts(market: Market) {
  return useQuery({
    queryKey: [...root(market), "alerts"],
    queryFn: getDashboardAlerts,
  });
}

export function useSuperAdminDashboardRevenueTrend(market: Market) {
  return useQuery({
    queryKey: [...root(market), "revenue-trend"],
    queryFn: getDashboardRevenueTrend,
  });
}
