import { apiClient } from "@/lib/api/client";
import type {
  AdminDashboardKitchenActivityDto,
  AdminDashboardSummaryDto,
  ApiSuccess,
} from "@repo/shared";

const DASHBOARD_PATH = "/admin/dashboard";

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummaryDto> {
  const response = await apiClient.get<ApiSuccess<AdminDashboardSummaryDto>>(
    `${DASHBOARD_PATH}/summary`,
  );
  return response.data.data;
}

export async function getAdminDashboardKitchenActivity(): Promise<AdminDashboardKitchenActivityDto> {
  const response = await apiClient.get<
    ApiSuccess<AdminDashboardKitchenActivityDto>
  >(`${DASHBOARD_PATH}/kitchen-activity`);
  return response.data.data;
}
