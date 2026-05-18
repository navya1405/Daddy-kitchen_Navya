import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  DeliveryStaffAvailabilityDto,
  KdsCollectBalanceRequest,
  KdsDeliveryAssignmentRequest,
  KdsDeliveryStatusRequest,
  KdsHandoverRequest,
  KdsOrderAcceptRequest,
  KdsOrderCancelRequest,
  KdsOrderDetailDto,
  KdsOrderItemStatusRequest,
  KdsOrderListDto,
  KdsOrderStatusRequest,
  KdsStation,
  KdsView,
} from "@repo/shared";

const base = (outletCode: string) => `/kds/outlets/${outletCode}`;

export type KdsListParams = {
  outletCode: string;
  station: KdsStation;
  view: KdsView;
  search?: string;
  timing?: Array<"instant" | "pre-order">;
  fulfillmentType?: Array<"delivery" | "pickup">;
  categoryIds?: string[];
};

export async function listKdsOrders(
  params: KdsListParams,
): Promise<KdsOrderListDto> {
  const response = await apiClient.get<ApiSuccess<KdsOrderListDto>>(
    `${base(params.outletCode)}/${params.station}/${params.view}`,
    {
      params: {
        search: params.search?.trim() ? params.search.trim() : undefined,
        timing: params.timing?.length ? params.timing.join(",") : undefined,
        fulfillmentType: params.fulfillmentType?.length
          ? params.fulfillmentType.join(",")
          : undefined,
        categoryIds: params.categoryIds?.length
          ? params.categoryIds.join(",")
          : undefined,
      },
    },
  );
  return response.data.data;
}

export async function getKdsOrder(
  outletCode: string,
  orderId: string,
): Promise<KdsOrderDetailDto> {
  const response = await apiClient.get<ApiSuccess<KdsOrderDetailDto>>(
    `${base(outletCode)}/orders/${orderId}`,
  );
  return response.data.data;
}

export async function listKdsDeliveryStaff(
  outletCode: string,
): Promise<DeliveryStaffAvailabilityDto[]> {
  const response = await apiClient.get<
    ApiSuccess<DeliveryStaffAvailabilityDto[]>
  >(`${base(outletCode)}/delivery-staff`);
  return response.data.data;
}

async function postOrderAction<Body>(
  path: string,
  body: Body,
): Promise<KdsOrderDetailDto> {
  const response = await apiClient.post<ApiSuccess<KdsOrderDetailDto>>(
    path,
    body,
  );
  return response.data.data;
}

export function acceptKdsOrder(
  outletCode: string,
  orderId: string,
  body: KdsOrderAcceptRequest = {},
): Promise<KdsOrderDetailDto> {
  return postOrderAction(`${base(outletCode)}/orders/${orderId}/accept`, body);
}

export function cancelKdsOrder(
  outletCode: string,
  orderId: string,
  body: KdsOrderCancelRequest,
): Promise<KdsOrderDetailDto> {
  return postOrderAction(`${base(outletCode)}/orders/${orderId}/cancel`, body);
}

export function updateKdsOrderStatus(
  outletCode: string,
  orderId: string,
  body: KdsOrderStatusRequest,
): Promise<KdsOrderDetailDto> {
  return postOrderAction(`${base(outletCode)}/orders/${orderId}/status`, body);
}

export function updateKdsOrderItemStatus(
  outletCode: string,
  orderId: string,
  itemId: string,
  body: KdsOrderItemStatusRequest,
): Promise<KdsOrderDetailDto> {
  return postOrderAction(
    `${base(outletCode)}/orders/${orderId}/items/${itemId}/status`,
    body,
  );
}

export function collectKdsOrderBalance(
  outletCode: string,
  orderId: string,
  body: KdsCollectBalanceRequest,
): Promise<KdsOrderDetailDto> {
  return postOrderAction(
    `${base(outletCode)}/orders/${orderId}/collect-balance`,
    body,
  );
}

export function handoverKdsOrder(
  outletCode: string,
  orderId: string,
  body: KdsHandoverRequest = {},
): Promise<KdsOrderDetailDto> {
  return postOrderAction(
    `${base(outletCode)}/orders/${orderId}/handover`,
    body,
  );
}

export function setKdsDeliveryAssignment(
  outletCode: string,
  orderId: string,
  body: KdsDeliveryAssignmentRequest,
): Promise<KdsOrderDetailDto> {
  return postOrderAction(
    `${base(outletCode)}/orders/${orderId}/delivery-assignment`,
    body,
  );
}

export function updateKdsDeliveryStatus(
  outletCode: string,
  orderId: string,
  body: KdsDeliveryStatusRequest,
): Promise<KdsOrderDetailDto> {
  return postOrderAction(
    `${base(outletCode)}/orders/${orderId}/delivery-status`,
    body,
  );
}
