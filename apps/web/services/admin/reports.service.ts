import { apiClient } from "@/lib/api/client";
import type {
  AdminReportByBrandDto,
  AdminReportItemFeedbackOverviewDto,
  AdminReportSalesQuery,
  AdminReportSummaryDto,
  AdminReportTopItemsDto,
  AdminReportTopItemsQuery,
  ApiSuccess,
} from "@repo/shared";

const REPORTS_PATH = "/admin/reports/sales";

function rangeParams(query: AdminReportSalesQuery): Record<string, string> {
  const params: Record<string, string> = { range: query.range };
  if (query.from) params.from = query.from;
  if (query.to) params.to = query.to;
  return params;
}

export async function getAdminReportSummary(
  query: AdminReportSalesQuery,
): Promise<AdminReportSummaryDto> {
  const response = await apiClient.get<ApiSuccess<AdminReportSummaryDto>>(
    `${REPORTS_PATH}/summary`,
    { params: rangeParams(query) },
  );
  return response.data.data;
}

export async function getAdminReportTopItems(
  query: AdminReportTopItemsQuery,
): Promise<AdminReportTopItemsDto> {
  const params: Record<string, string> = {
    ...rangeParams(query),
    sort: query.sort,
  };
  if (query.brandId) params.brandId = query.brandId;

  const response = await apiClient.get<ApiSuccess<AdminReportTopItemsDto>>(
    `${REPORTS_PATH}/top-items`,
    { params },
  );
  return response.data.data;
}

export async function getAdminReportByBrand(
  query: AdminReportSalesQuery,
): Promise<AdminReportByBrandDto> {
  const response = await apiClient.get<ApiSuccess<AdminReportByBrandDto>>(
    `${REPORTS_PATH}/by-brand`,
    { params: rangeParams(query) },
  );
  return response.data.data;
}

export async function getAdminReportItemFeedback(
  query: AdminReportSalesQuery,
): Promise<AdminReportItemFeedbackOverviewDto> {
  const response = await apiClient.get<
    ApiSuccess<AdminReportItemFeedbackOverviewDto>
  >(`${REPORTS_PATH}/item-feedback`, { params: rangeParams(query) });
  return response.data.data;
}

export async function exportAdminReport(
  query: AdminReportSalesQuery,
): Promise<Blob> {
  const response = await apiClient.get(`${REPORTS_PATH}/export`, {
    params: rangeParams(query),
    responseType: "blob",
  });
  return response.data as Blob;
}
