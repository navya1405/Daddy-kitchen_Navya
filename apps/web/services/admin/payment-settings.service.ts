import { apiClient } from "@/lib/api/client";
import type {
  AdminUpdateOutletPaymentSettingsInput,
  ApiSuccess,
  OutletPaymentSettings,
} from "@repo/shared";

const BASE_PATH = "/admin/payment-settings";

export async function getAdminPaymentSettings(): Promise<OutletPaymentSettings> {
  const response =
    await apiClient.get<ApiSuccess<OutletPaymentSettings>>(BASE_PATH);
  return response.data.data;
}

export async function updateAdminPaymentSettings(
  data: AdminUpdateOutletPaymentSettingsInput,
): Promise<OutletPaymentSettings> {
  const response = await apiClient.patch<ApiSuccess<OutletPaymentSettings>>(
    BASE_PATH,
    data,
  );
  return response.data.data;
}
