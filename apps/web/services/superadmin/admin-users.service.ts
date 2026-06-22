import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  SuperAdminAdminUserDto,
  SuperAdminAdminUsersListDto,
  SuperAdminCreateAdminUserInput,
  SuperAdminUpdateAdminUserInput,
} from "@repo/shared";

// The market is resolved server-side from the request context (the Super Admin
// portal is country-scoped), so these calls take no market argument.
const BASE_PATH = "/superadmin/admin-users";

export async function getAdminUsers(): Promise<SuperAdminAdminUserDto[]> {
  const response =
    await apiClient.get<ApiSuccess<SuperAdminAdminUsersListDto>>(BASE_PATH);
  return response.data.data.adminUsers;
}

export async function createAdminUser(
  data: SuperAdminCreateAdminUserInput,
): Promise<SuperAdminAdminUserDto> {
  const response = await apiClient.post<ApiSuccess<SuperAdminAdminUserDto>>(
    BASE_PATH,
    data,
  );
  return response.data.data;
}

export async function updateAdminUser({
  id,
  data,
}: {
  id: string;
  data: SuperAdminUpdateAdminUserInput;
}): Promise<SuperAdminAdminUserDto> {
  const response = await apiClient.patch<ApiSuccess<SuperAdminAdminUserDto>>(
    `${BASE_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

export async function deactivateAdminUser(
  id: string,
): Promise<SuperAdminAdminUserDto> {
  const response = await apiClient.post<ApiSuccess<SuperAdminAdminUserDto>>(
    `${BASE_PATH}/${id}/deactivate`,
  );
  return response.data.data;
}
