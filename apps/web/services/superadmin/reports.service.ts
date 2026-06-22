import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  SuperAdminSalesReportByBrandDto,
  SuperAdminSalesReportFeedbackByBrandDto,
  SuperAdminSalesReportKpisDto,
  SuperAdminSalesReportPreorderSummaryDto,
  SuperAdminSalesReportQuery,
  SuperAdminSalesReportStorePerformanceDto,
  SuperAdminSalesReportTopItemsDto,
} from "@repo/shared";

// The market is resolved server-side from the request context (the Super Admin
// portal is country-scoped), so these calls take no market argument — only the
// date-range query (week / month / 3m / custom).
const BASE_PATH = "/superadmin/reports/sales";

function rangeParams(
  query: SuperAdminSalesReportQuery,
): Record<string, string> {
  const params: Record<string, string> = { range: query.range };
  if (query.from) params.from = query.from;
  if (query.to) params.to = query.to;
  return params;
}

export async function getSalesReportKpis(
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportKpisDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminSalesReportKpisDto>
  >(`${BASE_PATH}/kpis`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getSalesReportByBrand(
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportByBrandDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminSalesReportByBrandDto>
  >(`${BASE_PATH}/by-brand`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getSalesReportTopItems(
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportTopItemsDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminSalesReportTopItemsDto>
  >(`${BASE_PATH}/top-items`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getSalesReportStorePerformance(
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportStorePerformanceDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminSalesReportStorePerformanceDto>
  >(`${BASE_PATH}/store-performance`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getSalesReportFeedbackByBrand(
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportFeedbackByBrandDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminSalesReportFeedbackByBrandDto>
  >(`${BASE_PATH}/feedback-by-brand`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getSalesReportPreorderSummary(
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportPreorderSummaryDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminSalesReportPreorderSummaryDto>
  >(`${BASE_PATH}/preorder-summary`, { params: rangeParams(query) });
  return response.data.data;
}

export async function exportSalesReport(
  query: SuperAdminSalesReportQuery,
): Promise<Blob> {
  const response = await apiClient.get(`${BASE_PATH}/export`, {
    params: rangeParams(query),
    responseType: "blob",
  });
  return response.data as Blob;
}
