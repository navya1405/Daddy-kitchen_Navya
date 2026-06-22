import { useQuery } from "@tanstack/react-query";

import type {
  AdminReportSalesQuery,
  AdminReportTopItemsQuery,
  Market,
} from "@repo/shared";

import {
  getAdminReportByBrand,
  getAdminReportItemFeedback,
  getAdminReportSummary,
  getAdminReportTopItems,
} from "@/services/admin/reports.service";

export function adminReportSummaryKey(
  market: Market,
  query: AdminReportSalesQuery,
) {
  return ["admin", "reports", "summary", market, query] as const;
}

export function adminReportTopItemsKey(
  market: Market,
  query: AdminReportTopItemsQuery,
) {
  return ["admin", "reports", "top-items", market, query] as const;
}

export function adminReportByBrandKey(
  market: Market,
  query: AdminReportSalesQuery,
) {
  return ["admin", "reports", "by-brand", market, query] as const;
}

export function adminReportItemFeedbackKey(
  market: Market,
  query: AdminReportSalesQuery,
) {
  return ["admin", "reports", "item-feedback", market, query] as const;
}

export function useAdminReportSummary(
  market: Market,
  query: AdminReportSalesQuery,
) {
  return useQuery({
    queryKey: adminReportSummaryKey(market, query),
    queryFn: () => getAdminReportSummary(query),
    placeholderData: (previous) => previous,
  });
}

export function useAdminReportTopItems(
  market: Market,
  query: AdminReportTopItemsQuery,
) {
  return useQuery({
    queryKey: adminReportTopItemsKey(market, query),
    queryFn: () => getAdminReportTopItems(query),
    placeholderData: (previous) => previous,
  });
}

export function useAdminReportByBrand(
  market: Market,
  query: AdminReportSalesQuery,
) {
  return useQuery({
    queryKey: adminReportByBrandKey(market, query),
    queryFn: () => getAdminReportByBrand(query),
    placeholderData: (previous) => previous,
  });
}

export function useAdminReportItemFeedback(
  market: Market,
  query: AdminReportSalesQuery,
) {
  return useQuery({
    queryKey: adminReportItemFeedbackKey(market, query),
    queryFn: () => getAdminReportItemFeedback(query),
    placeholderData: (previous) => previous,
  });
}
