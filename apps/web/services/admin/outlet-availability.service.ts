import type {
  AdminOutletAvailabilityDto,
  AdminUpdateOutletAvailabilityInput,
  ApiSuccess,
} from "@repo/shared";

import { apiClient } from "@/lib/api/client";

const PATH = "/admin/outlet-availability";

export async function getAdminOutletAvailability() {
  const response = await apiClient.get<ApiSuccess<AdminOutletAvailabilityDto>>(PATH);
  return response.data.data;
}

export async function updateAdminOutletAvailability(
  input: AdminUpdateOutletAvailabilityInput,
) {
  const response = await apiClient.patch<ApiSuccess<AdminOutletAvailabilityDto>>(
    PATH,
    input,
  );
  return response.data.data;
}
