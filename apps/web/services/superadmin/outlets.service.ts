import { apiClient } from "@/lib/api/client";
import type {
  AdminCreateOutletInput,
  AdminGrantOutletAccessInput,
  AdminUpdateOutletInput,
  ApiSuccess,
  BasicUserDto,
  OutletMembershipDto,
  OutletDto,
} from "@repo/shared";

const BASE_PATH = "/superadmin/outlets";

export async function getOutlets(): Promise<OutletDto[]> {
  const response = await apiClient.get<ApiSuccess<OutletDto[]>>(BASE_PATH);
  return response.data.data;
}

export async function createOutlet(
  data: AdminCreateOutletInput,
): Promise<OutletDto> {
  const response = await apiClient.post<ApiSuccess<OutletDto>>(BASE_PATH, data);
  return response.data.data;
}

export async function updateOutlet({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateOutletInput;
}): Promise<OutletDto> {
  const response = await apiClient.put<ApiSuccess<OutletDto>>(
    `${BASE_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

export async function deleteOutlet(id: string): Promise<boolean> {
  await apiClient.delete(`${BASE_PATH}/${id}`);
  return true;
}

export async function grantOutletAccess({
  id,
  data,
}: {
  id: string;
  data: AdminGrantOutletAccessInput;
}): Promise<OutletMembershipDto> {
  const response = await apiClient.post<ApiSuccess<OutletMembershipDto>>(
    `${BASE_PATH}/${id}/admin`,
    data,
  );
  return response.data.data;
}

export async function getUsers(): Promise<BasicUserDto[]> {
  const response =
    await apiClient.get<ApiSuccess<BasicUserDto[]>>("/superadmin/users");
  return response.data.data;
}
