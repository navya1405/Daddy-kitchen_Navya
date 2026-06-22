import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  DeliveryAssignmentBucket,
  DeliveryEtaRequest,
  DeliveryFailedRequest,
  DeliveryOrderCardDto,
  DeliveryOrderDetailDto,
  DeliveryProfileDto,
} from "@repo/shared";

const base = "/delivery";

export type DeliveryListParams = {
  bucket: DeliveryAssignmentBucket;
  outletCode?: string;
};

export type DeliveryHistoryParams = {
  from?: string;
  to?: string;
  outletCode?: string;
  cursor?: string;
  limit?: number;
};

export async function getDeliveryProfile(): Promise<DeliveryProfileDto> {
  const response = await apiClient.get<ApiSuccess<DeliveryProfileDto>>(
    `${base}/me`,
  );
  return response.data.data;
}

export async function listDeliveryOrders(
  params: DeliveryListParams,
): Promise<DeliveryOrderCardDto[]> {
  const response = await apiClient.get<ApiSuccess<DeliveryOrderCardDto[]>>(
    `${base}/me/orders`,
    {
      params: {
        bucket: params.bucket,
        outletCode: params.outletCode || undefined,
      },
    },
  );
  return response.data.data;
}

export async function getDeliveryOrder(
  orderId: string,
): Promise<DeliveryOrderDetailDto> {
  const response = await apiClient.get<ApiSuccess<DeliveryOrderDetailDto>>(
    `${base}/me/orders/${orderId}`,
  );
  return response.data.data;
}

async function patchOrderAction<
  Body extends Record<string, unknown> | undefined,
>(path: string, body?: Body): Promise<DeliveryOrderDetailDto> {
  const response = await apiClient.patch<ApiSuccess<DeliveryOrderDetailDto>>(
    path,
    body ?? {},
  );
  return response.data.data;
}

async function postOrderAction<
  Body extends Record<string, unknown> | undefined,
>(path: string, body?: Body): Promise<DeliveryOrderDetailDto> {
  const response = await apiClient.post<ApiSuccess<DeliveryOrderDetailDto>>(
    path,
    body ?? {},
  );
  return response.data.data;
}

export function markDeliveryPickedUp(
  orderId: string,
): Promise<DeliveryOrderDetailDto> {
  return postOrderAction(`${base}/me/orders/${orderId}/picked-up`);
}

export function markDeliveryDelivered(
  orderId: string,
): Promise<DeliveryOrderDetailDto> {
  return postOrderAction(`${base}/me/orders/${orderId}/delivered`);
}

export function collectDeliveryPayment(
  orderId: string,
): Promise<DeliveryOrderDetailDto> {
  return postOrderAction(`${base}/me/orders/${orderId}/collect-payment`);
}

export function markDeliveryFailed(
  orderId: string,
  body: DeliveryFailedRequest,
): Promise<DeliveryOrderDetailDto> {
  return postOrderAction(`${base}/me/orders/${orderId}/failed`, body);
}

export function updateDeliveryEta(
  orderId: string,
  body: DeliveryEtaRequest,
): Promise<DeliveryOrderDetailDto> {
  return patchOrderAction(`${base}/me/orders/${orderId}/eta`, body);
}

export async function listDeliveryHistory(
  params: DeliveryHistoryParams,
): Promise<DeliveryOrderCardDto[]> {
  const response = await apiClient.get<ApiSuccess<DeliveryOrderCardDto[]>>(
    `${base}/me/history`,
    {
      params: {
        from: params.from || undefined,
        to: params.to || undefined,
        outletCode: params.outletCode || undefined,
        cursor: params.cursor || undefined,
        limit: params.limit,
      },
    },
  );
  return response.data.data;
}
