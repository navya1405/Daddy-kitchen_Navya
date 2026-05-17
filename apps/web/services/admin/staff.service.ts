import { apiClient } from "@/lib/api/client";
import type {
  AdminCreateStaffRoleAssignmentInput,
  AdminStaffRoleAssignmentDto,
  AdminStaffUserDto,
  AdminUpdateStaffRoleAssignmentInput,
  ApiSuccess,
} from "@repo/shared";

const STAFF_PATH = "/admin/staff";

export async function getAdminStaffUsers(
  search?: string,
): Promise<AdminStaffUserDto[]> {
  const response = await apiClient.get<ApiSuccess<AdminStaffUserDto[]>>(
    `${STAFF_PATH}/users`,
    {
      params: search?.trim() ? { search: search.trim() } : undefined,
    },
  );
  return response.data.data;
}

export async function getAdminStaffRoleAssignments(): Promise<
  AdminStaffRoleAssignmentDto[]
> {
  const response = await apiClient.get<
    ApiSuccess<AdminStaffRoleAssignmentDto[]>
  >(`${STAFF_PATH}/role-assignments`);
  return response.data.data;
}

export async function createAdminStaffRoleAssignment(
  data: AdminCreateStaffRoleAssignmentInput,
): Promise<AdminStaffRoleAssignmentDto> {
  const response = await apiClient.post<
    ApiSuccess<AdminStaffRoleAssignmentDto>
  >(`${STAFF_PATH}/role-assignments`, data);
  return response.data.data;
}

export async function updateAdminStaffRoleAssignment({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateStaffRoleAssignmentInput;
}): Promise<AdminStaffRoleAssignmentDto> {
  const response = await apiClient.patch<
    ApiSuccess<AdminStaffRoleAssignmentDto>
  >(`${STAFF_PATH}/role-assignments/${id}`, data);
  return response.data.data;
}

export async function deactivateAdminStaffRoleAssignment(
  id: string,
): Promise<boolean> {
  await apiClient.delete(`${STAFF_PATH}/role-assignments/${id}`);
  return true;
}
