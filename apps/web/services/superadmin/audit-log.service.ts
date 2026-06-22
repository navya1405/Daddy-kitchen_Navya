import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  SuperAdminAuditLogPageDto,
  SuperAdminAuditLogQuery,
  SuperAdminAuditLogRecentDto,
} from "@repo/shared";

// The market is resolved server-side from the request context (the Super Admin
// portal is country-scoped), so these calls take no market argument.
const BASE_PATH = "/superadmin/audit-log";

// Filters shared by the full-log list and the CSV export. All optional.
export type AuditLogFilters = {
  actorUserId?: string;
  module?: string;
  action?: string;
  from?: string;
  to?: string;
};

function filterParams(filters: AuditLogFilters): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.actorUserId) params.actorUserId = filters.actorUserId;
  if (filters.module) params.module = filters.module;
  if (filters.action) params.action = filters.action;
  if (filters.from) params.from = filters.from;
  if (filters.to) params.to = filters.to;
  return params;
}

export async function getRecentAuditLog(): Promise<SuperAdminAuditLogRecentDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminAuditLogRecentDto>
  >(`${BASE_PATH}/recent`);
  return response.data.data;
}

export async function getAuditLog(
  query: SuperAdminAuditLogQuery,
): Promise<SuperAdminAuditLogPageDto> {
  const params: Record<string, string | number> = {
    ...filterParams(query),
    page: query.page,
    pageSize: query.pageSize,
  };
  const response = await apiClient.get<ApiSuccess<SuperAdminAuditLogPageDto>>(
    `${BASE_PATH}`,
    { params },
  );
  return response.data.data;
}

export async function exportAuditLog(filters: AuditLogFilters): Promise<Blob> {
  const response = await apiClient.get(`${BASE_PATH}/export`, {
    params: filterParams(filters),
    responseType: "blob",
  });
  return response.data as Blob;
}
