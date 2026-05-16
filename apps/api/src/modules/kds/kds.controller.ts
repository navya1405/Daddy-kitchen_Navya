import type {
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
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireValidatedBody,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import {
  acceptKdsOrder,
  cancelKdsOrder,
  collectKdsOrderBalance,
  getKdsOrderDetail,
  listKdsOrders,
  handoverKdsOrder,
  setKdsDeliveryAssignment,
  updateKdsDeliveryStatus,
  updateKdsOrderItemStatus,
  updateKdsOrderStatus,
} from "./kds.service.js";
import type {
  KdsListParams,
  KdsListQuery,
  KdsOrderItemParams,
  KdsOrderParams,
} from "./kds.schemas.js";

export async function listKdsOrdersController(req: Request, res: Response) {
  const params = requireValidatedParams<KdsListParams>(req);
  const query = requireValidatedQuery<KdsListQuery>(req);
  const result = await listKdsOrders({
    market: readRequestMarket(req),
    ...params,
    query,
  });

  return sendSuccess<KdsOrderListDto>(res, result);
}

export async function getKdsOrderController(req: Request, res: Response) {
  const params = requireValidatedParams<KdsOrderParams>(req);
  const result = await getKdsOrderDetail({
    market: readRequestMarket(req),
    ...params,
  });

  return sendSuccess<KdsOrderDetailDto>(res, result);
}

export async function acceptKdsOrderController(req: Request, res: Response) {
  const params = requireValidatedParams<KdsOrderParams>(req);
  const body = requireValidatedBody<KdsOrderAcceptRequest>(req);
  const result = await acceptKdsOrder({
    market: readRequestMarket(req),
    ...params,
    body,
  });

  return sendSuccess<KdsOrderDetailDto>(res, result);
}

export async function cancelKdsOrderController(req: Request, res: Response) {
  const params = requireValidatedParams<KdsOrderParams>(req);
  const body = requireValidatedBody<KdsOrderCancelRequest>(req);
  const result = await cancelKdsOrder({
    market: readRequestMarket(req),
    ...params,
    body,
  });

  return sendSuccess<KdsOrderDetailDto>(res, result);
}

export async function updateKdsOrderStatusController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<KdsOrderParams>(req);
  const body = requireValidatedBody<KdsOrderStatusRequest>(req);
  const result = await updateKdsOrderStatus({
    market: readRequestMarket(req),
    ...params,
    body,
  });

  return sendSuccess<KdsOrderDetailDto>(res, result);
}

export async function updateKdsOrderItemStatusController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<KdsOrderItemParams>(req);
  const body = requireValidatedBody<KdsOrderItemStatusRequest>(req);
  const result = await updateKdsOrderItemStatus({
    market: readRequestMarket(req),
    ...params,
    body,
  });

  return sendSuccess<KdsOrderDetailDto>(res, result);
}

export async function collectKdsOrderBalanceController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<KdsOrderParams>(req);
  const body = requireValidatedBody<KdsCollectBalanceRequest>(req);
  const result = await collectKdsOrderBalance({
    market: readRequestMarket(req),
    ...params,
    body,
  });

  return sendSuccess<KdsOrderDetailDto>(res, result);
}

export async function handoverKdsOrderController(req: Request, res: Response) {
  const params = requireValidatedParams<KdsOrderParams>(req);
  const body = requireValidatedBody<KdsHandoverRequest>(req);
  const result = await handoverKdsOrder({
    market: readRequestMarket(req),
    ...params,
    body,
  });

  return sendSuccess<KdsOrderDetailDto>(res, result);
}

export async function setKdsDeliveryAssignmentController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<KdsOrderParams>(req);
  const body = requireValidatedBody<KdsDeliveryAssignmentRequest>(req);
  const result = await setKdsDeliveryAssignment({
    market: readRequestMarket(req),
    ...params,
    body,
  });

  return sendSuccess<KdsOrderDetailDto>(res, result);
}

export async function updateKdsDeliveryStatusController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<KdsOrderParams>(req);
  const body = requireValidatedBody<KdsDeliveryStatusRequest>(req);
  const result = await updateKdsDeliveryStatus({
    market: readRequestMarket(req),
    ...params,
    body,
  });

  return sendSuccess<KdsOrderDetailDto>(res, result);
}
