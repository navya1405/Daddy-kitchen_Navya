import { useQuery } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  getAdminDashboardKitchenActivity,
  getAdminDashboardSummary,
} from "@/services/admin/dashboard.service";

// FR-85: dashboard figures must reflect changes within 30s. Treat data as stale
// after 30s and poll on the same cadence so kitchen status flips show through.
const DASHBOARD_REFRESH_MS = 30_000;

export function adminDashboardSummaryKey(market: Market) {
  return ["admin", "dashboard", "summary", market] as const;
}

export function adminDashboardKitchenActivityKey(market: Market) {
  return ["admin", "dashboard", "kitchen-activity", market] as const;
}

export function useAdminDashboardSummary(market: Market) {
  return useQuery({
    queryKey: adminDashboardSummaryKey(market),
    queryFn: getAdminDashboardSummary,
    staleTime: DASHBOARD_REFRESH_MS,
    refetchInterval: DASHBOARD_REFRESH_MS,
  });
}

export function useAdminDashboardKitchenActivity(market: Market) {
  return useQuery({
    queryKey: adminDashboardKitchenActivityKey(market),
    queryFn: getAdminDashboardKitchenActivity,
    staleTime: DASHBOARD_REFRESH_MS,
    refetchInterval: DASHBOARD_REFRESH_MS,
  });
}
