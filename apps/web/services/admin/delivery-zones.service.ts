import { apiClient } from "@/lib/api/client";
import type {
  AdminBulkCreatePostalDeliveryZonesDto,
  AdminBulkCreatePostalDeliveryZonesInput,
  AdminCreateDeliveryZoneInput,
  AdminDeliveryZoneDto,
  AdminUpdateDeliveryZoneInput,
  ApiSuccess,
} from "@repo/shared";

const BASE_PATH = "/admin/delivery-zones";

export async function getAdminDeliveryZones(): Promise<AdminDeliveryZoneDto[]> {
  const response = await apiClient.get<ApiSuccess<AdminDeliveryZoneDto[]>>(
    BASE_PATH,
  );
  return response.data.data;
}

export async function createAdminDeliveryZone(
  data: AdminCreateDeliveryZoneInput,
): Promise<AdminDeliveryZoneDto> {
  const response = await apiClient.post<ApiSuccess<AdminDeliveryZoneDto>>(
    BASE_PATH,
    data,
  );
  return response.data.data;
}

export async function bulkCreatePostalDeliveryZones(
  data: AdminBulkCreatePostalDeliveryZonesInput,
): Promise<AdminBulkCreatePostalDeliveryZonesDto> {
  const response = await apiClient.post<
    ApiSuccess<AdminBulkCreatePostalDeliveryZonesDto>
  >(`${BASE_PATH}/bulk-postal-codes`, data);
  return response.data.data;
}

export async function updateAdminDeliveryZone({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateDeliveryZoneInput;
}): Promise<AdminDeliveryZoneDto> {
  const response = await apiClient.patch<ApiSuccess<AdminDeliveryZoneDto>>(
    `${BASE_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

export async function deleteAdminDeliveryZone(id: string): Promise<boolean> {
  await apiClient.delete(`${BASE_PATH}/${id}`);
  return true;
}
