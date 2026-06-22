import type {
  DeliveryOrderCardDto,
  DeliveryOrderDetailDto,
  DeliveryProfileDto,
  DeliveryStaffAvailabilityDto,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import {
  collectDeliveryPaymentForRider,
  getDeliveryOrderForRider,
  getDeliveryProfile,
  listDeliveryStaffAvailability,
  listDeliveryHistoryForRider,
  listDeliveryOrdersForRider,
  markDeliveryDeliveredForRider,
  markDeliveryFailedForRider,
  markDeliveryPickedUpForRider,
  updateDeliveryEtaForRider,
} from "./delivery.service.js";
import type {
  DeliveryEtaRequestInput,
  DeliveryFailedRequestInput,
  DeliveryHistoryQueryInput,
  DeliveryListQueryInput,
  DeliveryOrderParams,
  DeliveryStaffAvailabilityParams,
} from "./delivery.schemas.js";

export async function listDeliveryStaffAvailabilityController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<DeliveryStaffAvailabilityParams>(req);
  const result = await listDeliveryStaffAvailability({
    market: readRequestMarket(req),
    outletCode: params.outletCode,
  });

  return sendSuccess<DeliveryStaffAvailabilityDto[]>(res, result);
}

export async function getDeliveryProfileController(
  req: Request,
  res: Response,
) {
  const authorization = requireAuthorization(req);
  const result = await getDeliveryProfile({
    userId: authorization.user.id,
    market: readRequestMarket(req),
  });

  return sendSuccess<DeliveryProfileDto>(res, result);
}

export async function listDeliveryOrdersController(
  req: Request,
  res: Response,
) {
  const authorization = requireAuthorization(req);
  const query = requireValidatedQuery<DeliveryListQueryInput>(req);
  const result = await listDeliveryOrdersForRider({
    userId: authorization.user.id,
    market: readRequestMarket(req),
    bucket: query.bucket,
    outletCode: query.outletCode,
  });

  return sendSuccess<DeliveryOrderCardDto[]>(res, result);
}

export async function getDeliveryOrderController(req: Request, res: Response) {
  const authorization = requireAuthorization(req);
  const params = requireValidatedParams<DeliveryOrderParams>(req);
  const result = await getDeliveryOrderForRider({
    userId: authorization.user.id,
    market: readRequestMarket(req),
    orderId: params.orderId,
  });

  return sendSuccess<DeliveryOrderDetailDto>(res, result);
}

export async function markDeliveryPickedUpController(
  req: Request,
  res: Response,
) {
  const authorization = requireAuthorization(req);
  const params = requireValidatedParams<DeliveryOrderParams>(req);
  const result = await markDeliveryPickedUpForRider({
    userId: authorization.user.id,
    market: readRequestMarket(req),
    orderId: params.orderId,
  });

  return sendSuccess<DeliveryOrderDetailDto>(res, result);
}

export async function markDeliveryDeliveredController(
  req: Request,
  res: Response,
) {
  const authorization = requireAuthorization(req);
  const params = requireValidatedParams<DeliveryOrderParams>(req);
  const result = await markDeliveryDeliveredForRider({
    userId: authorization.user.id,
    market: readRequestMarket(req),
    orderId: params.orderId,
  });

  return sendSuccess<DeliveryOrderDetailDto>(res, result);
}

export async function collectDeliveryPaymentController(
  req: Request,
  res: Response,
) {
  const authorization = requireAuthorization(req);
  const params = requireValidatedParams<DeliveryOrderParams>(req);
  const result = await collectDeliveryPaymentForRider({
    userId: authorization.user.id,
    market: readRequestMarket(req),
    orderId: params.orderId,
  });

  return sendSuccess<DeliveryOrderDetailDto>(res, result);
}

export async function markDeliveryFailedController(
  req: Request,
  res: Response,
) {
  const authorization = requireAuthorization(req);
  const params = requireValidatedParams<DeliveryOrderParams>(req);
  const body = requireValidatedBody<DeliveryFailedRequestInput>(req);
  const result = await markDeliveryFailedForRider({
    userId: authorization.user.id,
    market: readRequestMarket(req),
    orderId: params.orderId,
    reason: body.reason,
  });

  return sendSuccess<DeliveryOrderDetailDto>(res, result);
}

export async function updateDeliveryEtaController(req: Request, res: Response) {
  const authorization = requireAuthorization(req);
  const params = requireValidatedParams<DeliveryOrderParams>(req);
  const body = requireValidatedBody<DeliveryEtaRequestInput>(req);
  const result = await updateDeliveryEtaForRider({
    userId: authorization.user.id,
    market: readRequestMarket(req),
    orderId: params.orderId,
    estimatedDeliveryMinutes: body.estimatedDeliveryMinutes,
  });

  return sendSuccess<DeliveryOrderDetailDto>(res, result);
}

export async function listDeliveryHistoryController(
  req: Request,
  res: Response,
) {
  const authorization = requireAuthorization(req);
  const query = requireValidatedQuery<DeliveryHistoryQueryInput>(req);
  const result = await listDeliveryHistoryForRider({
    userId: authorization.user.id,
    market: readRequestMarket(req),
    query,
  });

  return sendSuccess<DeliveryOrderCardDto[]>(res, result);
}
