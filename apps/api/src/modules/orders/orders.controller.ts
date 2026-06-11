import type {
  PublicOrderCancelDto,
  PublicOrderCancelRequest,
  PublicGuestTrackedOrderListDto,
  PublicOrderCreateDto,
  PublicOrderCreateRequest,
  PublicOrderDetailDto,
  PublicOrderTimelineDto,
} from "@repo/shared";
import type { Request, Response } from "express";

import { ValidationError } from "@/errors/validation-error.js";
import {
  readRequestMarket,
  requireValidatedBody,
  requireValidatedParams,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import {
  cancelPublicPreOrder,
  createCustomerOrder,
  createGuestTrackingCookie,
  getPublicOrderDetail,
  getPublicOrderTimeline,
  listGuestTrackedOrders,
} from "./orders.service.js";
import type { PublicOrderParams } from "./orders.schemas.js";

export async function createOrderController(req: Request, res: Response) {
  const idempotencyKey = req.header("Idempotency-Key")?.trim();

  if (!idempotencyKey) {
    throw new ValidationError("Idempotency-Key header is required.", [
      { path: "Idempotency-Key", message: "Header is required." },
    ]);
  }

  const body = requireValidatedBody<PublicOrderCreateRequest>(req);
  const order = await createCustomerOrder({
    market: readRequestMarket(req),
    body,
    idempotencyKey,
    authorization: req.authorization,
  });

  if (!req.authorization) {
    const cookie = createGuestTrackingCookie(order.publicId);
    res.cookie(cookie.name, cookie.value, cookie.options);
  }

  return sendSuccess<PublicOrderCreateDto>(res, order, { statusCode: 201 });
}

export async function getOrderController(req: Request, res: Response) {
  const { publicId } = requireValidatedParams<PublicOrderParams>(req);
  const order = await getPublicOrderDetail({
    market: readRequestMarket(req),
    publicId,
    authorization: req.authorization,
    cookieHeader: req.headers.cookie,
  });

  return sendSuccess<PublicOrderDetailDto>(res, order);
}

export async function listGuestTrackedOrdersController(
  req: Request,
  res: Response,
) {
  const orders = await listGuestTrackedOrders({
    market: readRequestMarket(req),
    cookieHeader: req.headers.cookie,
  });

  return sendSuccess<PublicGuestTrackedOrderListDto>(res, orders);
}

export async function getOrderEventsController(req: Request, res: Response) {
  const { publicId } = requireValidatedParams<PublicOrderParams>(req);
  const timeline = await getPublicOrderTimeline({
    market: readRequestMarket(req),
    publicId,
    authorization: req.authorization,
    cookieHeader: req.headers.cookie,
  });

  return sendSuccess<PublicOrderTimelineDto>(res, timeline);
}

export async function cancelOrderController(req: Request, res: Response) {
  const { publicId } = requireValidatedParams<PublicOrderParams>(req);
  const body = requireValidatedBody<PublicOrderCancelRequest>(req);
  const result = await cancelPublicPreOrder({
    market: readRequestMarket(req),
    publicId,
    body,
    authorization: req.authorization,
    cookieHeader: req.headers.cookie,
  });

  return sendSuccess<PublicOrderCancelDto>(res, result);
}
