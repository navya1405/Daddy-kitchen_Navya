import { useQuery } from "@tanstack/react-query";

import type { Market, SuperAdminSalesReportQuery } from "@repo/shared";

import {
  getSalesReportByBrand,
  getSalesReportFeedbackByBrand,
  getSalesReportKpis,
  getSalesReportPreorderSummary,
  getSalesReportStorePerformance,
  getSalesReportTopItems,
} from "@/services/superadmin/reports.service";

// `market` only scopes the query cache key — the API resolves the country from
// the request context (single-market deployment).
const root = (market: Market) => ["superadmin", "reports", "sales", market] as const;

export function useSalesReportKpis(
  market: Market,
  query: SuperAdminSalesReportQuery,
) {
  return useQuery({
    queryKey: [...root(market), "kpis", query],
    queryFn: () => getSalesReportKpis(query),
    placeholderData: (previous) => previous,
  });
}

export function useSalesReportByBrand(
  market: Market,
  query: SuperAdminSalesReportQuery,
) {
  return useQuery({
    queryKey: [...root(market), "by-brand", query],
    queryFn: () => getSalesReportByBrand(query),
    placeholderData: (previous) => previous,
  });
}

export function useSalesReportTopItems(
  market: Market,
  query: SuperAdminSalesReportQuery,
) {
  return useQuery({
    queryKey: [...root(market), "top-items", query],
    queryFn: () => getSalesReportTopItems(query),
    placeholderData: (previous) => previous,
  });
}

export function useSalesReportStorePerformance(
  market: Market,
  query: SuperAdminSalesReportQuery,
) {
  return useQuery({
    queryKey: [...root(market), "store-performance", query],
    queryFn: () => getSalesReportStorePerformance(query),
    placeholderData: (previous) => previous,
  });
}

export function useSalesReportFeedbackByBrand(
  market: Market,
  query: SuperAdminSalesReportQuery,
) {
  return useQuery({
    queryKey: [...root(market), "feedback-by-brand", query],
    queryFn: () => getSalesReportFeedbackByBrand(query),
    placeholderData: (previous) => previous,
  });
}

export function useSalesReportPreorderSummary(
  market: Market,
  query: SuperAdminSalesReportQuery,
) {
  return useQuery({
    queryKey: [...root(market), "preorder-summary", query],
    queryFn: () => getSalesReportPreorderSummary(query),
    placeholderData: (previous) => previous,
  });
}
