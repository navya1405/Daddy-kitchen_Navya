import { apiClient } from "@/lib/api/client";
import type { ApiSuccess, SuperAdminPlatformConfigDto } from "@repo/shared";

// The market is resolved server-side from the request context (the Super Admin
// portal is country-scoped), so this call takes no market argument. Platform
// configuration is read-only here.
const BASE_PATH = "/superadmin/settings";

export async function getPlatformConfig(): Promise<SuperAdminPlatformConfigDto> {
  const response = await apiClient.get<ApiSuccess<SuperAdminPlatformConfigDto>>(
    `${BASE_PATH}/config`,
  );
  return response.data.data;
}
