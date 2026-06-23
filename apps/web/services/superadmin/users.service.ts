import { apiClient } from "@/lib/api/client";
import type {
  AdminUserSearchQuery,
  AdminUserSearchResponseDto,
  ApiSuccess,
} from "@repo/shared";

const USERS_PATH = "/superadmin/users";

export async function searchSuperAdminUsers(
  query: AdminUserSearchQuery,
): Promise<AdminUserSearchResponseDto> {
  const params: Record<string, string> = {};
  if (query.search) params.search = query.search;
  if (query.page) params.page = String(query.page);
  if (query.pageSize) params.pageSize = String(query.pageSize);

  const response = await apiClient.get<ApiSuccess<AdminUserSearchResponseDto>>(
    `${USERS_PATH}/search`,
    { params },
  );
  return response.data.data;
}
