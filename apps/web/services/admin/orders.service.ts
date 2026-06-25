import { apiClient } from "@/lib/api/client";
import type {
  AdminOrderAssignDeliveryRequest,
  AdminOrderCancelRequest,
  AdminOrderDeliveryPartnerDto,
  AdminOrderDetailDto,
  AdminOrderListDto,
  AdminOrderListQuery,
  ApiSuccess,
  OrderRefundPreviewDto,
} from "@repo/shared";

const ORDERS_PATH = "/admin/orders";

export async function listAdminOrders(
  query: AdminOrderListQuery,
): Promise<AdminOrderListDto> {
  const params: Record<string, string | number> = {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  };
  if (query.search) params.search = query.search;

  const response = await apiClient.get<ApiSuccess<AdminOrderListDto>>(
    ORDERS_PATH,
    { params },
  );
  return response.data.data;
}

export async function getAdminOrderDetail(
  id: string,
): Promise<AdminOrderDetailDto> {
  const response = await apiClient.get<ApiSuccess<AdminOrderDetailDto>>(
    `${ORDERS_PATH}/${id}`,
  );
  return response.data.data;
}

export async function getAdminOrderRefundPreview(
  id: string,
): Promise<OrderRefundPreviewDto> {
  const response = await apiClient.get<ApiSuccess<OrderRefundPreviewDto>>(
    `${ORDERS_PATH}/${id}/refund-preview`,
  );
  return response.data.data;
}

export async function listAdminOrderDeliveryPartners(): Promise<
  AdminOrderDeliveryPartnerDto[]
> {
  const response = await apiClient.get<
    ApiSuccess<AdminOrderDeliveryPartnerDto[]>
  >(`${ORDERS_PATH}/delivery-partners`);
  return response.data.data;
}

export async function cancelAdminOrder({
  id,
  data,
}: {
  id: string;
  data: AdminOrderCancelRequest;
}): Promise<AdminOrderDetailDto> {
  const response = await apiClient.post<ApiSuccess<AdminOrderDetailDto>>(
    `${ORDERS_PATH}/${id}/cancel`,
    data,
  );
  return response.data.data;
}

export async function assignAdminOrderDelivery({
  id,
  data,
}: {
  id: string;
  data: AdminOrderAssignDeliveryRequest;
}): Promise<AdminOrderDetailDto> {
  const response = await apiClient.post<ApiSuccess<AdminOrderDetailDto>>(
    `${ORDERS_PATH}/${id}/assign-delivery`,
    data,
  );
  return response.data.data;
}

export async function exportAdminOrders(query: {
  status: AdminOrderListQuery["status"];
  search?: string;
}): Promise<Blob> {
  const params: Record<string, string> = { status: query.status };
  if (query.search) params.search = query.search;

  const response = await apiClient.get(`${ORDERS_PATH}/export`, {
    params,
    responseType: "blob",
  });
  return response.data as Blob;
}
