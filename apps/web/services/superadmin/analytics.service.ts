import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  SuperAdminAnalyticsBrandPerformanceDto,
  SuperAdminAnalyticsKpisDto,
  SuperAdminAnalyticsOrdersByKitchenDto,
  SuperAdminAnalyticsQuery,
  SuperAdminAnalyticsRevenueByRestaurantDto,
  SuperAdminAnalyticsStoreCardsDto,
  SuperAdminAnalyticsStoreDetailDto,
} from "@repo/shared";

// The market is resolved server-side from the request context (the Super Admin
// portal is country-scoped), so these calls take no market argument — only the
// date-range query (7d / 30d / 3m / custom).
const BASE_PATH = "/superadmin/analytics";

function rangeParams(query: SuperAdminAnalyticsQuery): Record<string, string> {
  const params: Record<string, string> = { range: query.range };
  if (query.from) params.from = query.from;
  if (query.to) params.to = query.to;
  return params;
}

export async function getAnalyticsKpis(
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsKpisDto> {
  const response = await apiClient.get<ApiSuccess<SuperAdminAnalyticsKpisDto>>(
    `${BASE_PATH}/kpis`,
    { params: rangeParams(query) },
  );
  return response.data.data;
}

export async function getAnalyticsRevenueByRestaurant(
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsRevenueByRestaurantDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminAnalyticsRevenueByRestaurantDto>
  >(`${BASE_PATH}/revenue-by-restaurant`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getAnalyticsOrdersByKitchen(
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsOrdersByKitchenDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminAnalyticsOrdersByKitchenDto>
  >(`${BASE_PATH}/orders-by-kitchen`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getAnalyticsBrandPerformance(
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsBrandPerformanceDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminAnalyticsBrandPerformanceDto>
  >(`${BASE_PATH}/brand-performance`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getAnalyticsStoreCards(
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsStoreCardsDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminAnalyticsStoreCardsDto>
  >(`${BASE_PATH}/store-cards`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getAnalyticsStores(
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsStoreCardsDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminAnalyticsStoreCardsDto>
  >(`${BASE_PATH}/stores`, { params: rangeParams(query) });
  return response.data.data;
}

export async function getAnalyticsStoreDetail(
  outletId: string,
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsStoreDetailDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminAnalyticsStoreDetailDto>
  >(`${BASE_PATH}/stores/${outletId}`, { params: rangeParams(query) });
  return response.data.data;
}

export async function exportAnalyticsStore(
  outletId: string,
  query: SuperAdminAnalyticsQuery,
): Promise<Blob> {
  const response = await apiClient.get(
    `${BASE_PATH}/stores/${outletId}/export`,
    { params: rangeParams(query), responseType: "blob" },
  );
  return response.data as Blob;
}
