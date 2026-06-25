import { apiClient } from "@/lib/api/client";
import type {
  AdminRefundDetailDto,
  AdminRefundListDto,
  AdminRefundListQuery,
  ApiSuccess,
} from "@repo/shared";

const REFUNDS_PATH = "/admin/refunds";

export async function listAdminRefunds(
  query: AdminRefundListQuery,
): Promise<AdminRefundListDto> {
  const params: Record<string, string | number> = {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  };
  if (query.search) params.search = query.search;
  if (query.from) params.from = query.from;
  if (query.to) params.to = query.to;

  const response = await apiClient.get<ApiSuccess<AdminRefundListDto>>(
    REFUNDS_PATH,
    { params },
  );
  return response.data.data;
}

export async function getAdminRefundDetail(
  id: string,
): Promise<AdminRefundDetailDto> {
  const response = await apiClient.get<ApiSuccess<AdminRefundDetailDto>>(
    `${REFUNDS_PATH}/${id}`,
  );
  return response.data.data;
}

export async function retryAdminRefund(
  id: string,
): Promise<AdminRefundDetailDto> {
  const response = await apiClient.post<ApiSuccess<AdminRefundDetailDto>>(
    `${REFUNDS_PATH}/${id}/retry`,
  );
  return response.data.data;
}
