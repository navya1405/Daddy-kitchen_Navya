import { useQuery } from "@tanstack/react-query";

import type {
  Market,
  SuperAdminAnalyticsQuery,
} from "@repo/shared";

import {
  getAnalyticsBrandPerformance,
  getAnalyticsKpis,
  getAnalyticsOrdersByKitchen,
  getAnalyticsRevenueByRestaurant,
  getAnalyticsStoreDetail,
  getAnalyticsStores,
} from "@/services/superadmin/analytics.service";

// `market` only scopes the query cache key — the API resolves the country from
// the request context (single-market deployment).
const root = (market: Market) => ["superadmin", "analytics", market] as const;

export function useAnalyticsKpis(
  market: Market,
  query: SuperAdminAnalyticsQuery,
) {
  return useQuery({
    queryKey: [...root(market), "kpis", query],
    queryFn: () => getAnalyticsKpis(query),
    placeholderData: (previous) => previous,
  });
}

export function useAnalyticsRevenueByRestaurant(
  market: Market,
  query: SuperAdminAnalyticsQuery,
) {
  return useQuery({
    queryKey: [...root(market), "revenue-by-restaurant", query],
    queryFn: () => getAnalyticsRevenueByRestaurant(query),
    placeholderData: (previous) => previous,
  });
}

export function useAnalyticsOrdersByKitchen(
  market: Market,
  query: SuperAdminAnalyticsQuery,
) {
  return useQuery({
    queryKey: [...root(market), "orders-by-kitchen", query],
    queryFn: () => getAnalyticsOrdersByKitchen(query),
    placeholderData: (previous) => previous,
  });
}

export function useAnalyticsBrandPerformance(
  market: Market,
  query: SuperAdminAnalyticsQuery,
) {
  return useQuery({
    queryKey: [...root(market), "brand-performance", query],
    queryFn: () => getAnalyticsBrandPerformance(query),
    placeholderData: (previous) => previous,
  });
}

export function useAnalyticsStores(
  market: Market,
  query: SuperAdminAnalyticsQuery,
) {
  return useQuery({
    queryKey: [...root(market), "stores", query],
    queryFn: () => getAnalyticsStores(query),
    placeholderData: (previous) => previous,
  });
}

export function useAnalyticsStoreDetail(
  market: Market,
  outletId: string,
  query: SuperAdminAnalyticsQuery,
) {
  return useQuery({
    queryKey: [...root(market), "store-detail", outletId, query],
    queryFn: () => getAnalyticsStoreDetail(outletId, query),
    placeholderData: (previous) => previous,
  });
}
