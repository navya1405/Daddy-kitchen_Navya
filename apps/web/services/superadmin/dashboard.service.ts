import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  SuperAdminDashboardAlertsDto,
  SuperAdminDashboardKpisDto,
  SuperAdminRevenueTrendDto,
  SuperAdminTopLocationsDto,
} from "@repo/shared";

// The market is resolved server-side from the request context (the Super Admin
// portal is country-scoped), so these calls take no market argument.
const BASE_PATH = "/superadmin/dashboard";

export async function getDashboardKpis(): Promise<SuperAdminDashboardKpisDto> {
  const response = await apiClient.get<ApiSuccess<SuperAdminDashboardKpisDto>>(
    `${BASE_PATH}/kpis`,
  );
  return response.data.data;
}

export async function getDashboardTopLocations(): Promise<SuperAdminTopLocationsDto> {
  const response = await apiClient.get<ApiSuccess<SuperAdminTopLocationsDto>>(
    `${BASE_PATH}/top-locations`,
  );
  return response.data.data;
}

export async function getDashboardAlerts(): Promise<SuperAdminDashboardAlertsDto> {
  const response = await apiClient.get<ApiSuccess<SuperAdminDashboardAlertsDto>>(
    `${BASE_PATH}/alerts`,
  );
  return response.data.data;
}

export async function getDashboardRevenueTrend(): Promise<SuperAdminRevenueTrendDto> {
  const response = await apiClient.get<ApiSuccess<SuperAdminRevenueTrendDto>>(
    `${BASE_PATH}/revenue-trend`,
  );
  return response.data.data;
}
