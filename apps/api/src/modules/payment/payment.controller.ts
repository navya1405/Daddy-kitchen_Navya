import type {
  NormalizedWebhookEvent,
  PaymentProvider,
  PaymentRefundDto,
  PaymentRefundRequest,
  PublicOnlineOrderPaymentIntentRequest,
  PublicOnlineOrderPaymentParams,
  PublicOnlineOrderPaymentStatusDto,
  PaymentWebhookProviderParams,
  PublicOrderCreateDto,
  PublicPaymentIntentDto,
  PublicPaymentIntentRequest,
} from "@repo/shared";
import type { Request, Response } from "express";

import { ValidationError } from "@/errors/validation-error.js";
import {
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import { createGuestTrackingCookie } from "@/modules/orders/orders.service.js";

import {
  createOnlineOrderPaymentIntent,
  createGatewayPaymentIntent,
  getOnlineOrderPaymentStatus,
  getActivePaymentGateway,
  handlePaymentWebhook,
  placeOnlineOrderAsHandoff,
  refundPayment,
  retryOnlineOrderPayment,
} from "./payment.service.js";

export function getPaymentProviderController(req: Request, res: Response) {
  const gateway = getActivePaymentGateway(req.context.market);

  return sendSuccess<{ provider: PaymentProvider }>(res, {
    provider: gateway.provider,
  });
}

export async function createPaymentIntentController(
  req: Request,
  res: Response,
) {
  const idempotencyKey = req.header("Idempotency-Key")?.trim();

  if (!idempotencyKey) {
    throw new ValidationError("Idempotency-Key header is required.", [
      { path: "Idempotency-Key", message: "Header is required." },
    ]);
  }

  const body = requireValidatedBody<PublicPaymentIntentRequest>(req);
  const intent = await createGatewayPaymentIntent({
    market: req.context.market,
    body,
    idempotencyKey,
  });

  return sendSuccess<PublicPaymentIntentDto>(res, intent, { statusCode: 201 });
}

export async function createOnlineOrderPaymentIntentController(
  req: Request,
  res: Response,
) {
  const idempotencyKey = req.header("Idempotency-Key")?.trim();

  if (!idempotencyKey) {
    throw new ValidationError("Idempotency-Key header is required.", [
      { path: "Idempotency-Key", message: "Header is required." },
    ]);
  }

  const body = requireValidatedBody<PublicOnlineOrderPaymentIntentRequest>(req);
  const intent = await createOnlineOrderPaymentIntent({
    market: req.context.market,
    body,
    idempotencyKey,
    userId: req.authorization?.user.id ?? null,
    authorization: req.authorization,
  });

  return sendSuccess<PublicPaymentIntentDto>(res, intent, { statusCode: 201 });
}

export async function getOnlineOrderPaymentStatusController(
  req: Request,
  res: Response,
) {
  const { paymentId } = requireValidatedParams<PublicOnlineOrderPaymentParams>(req);
  const status = await getOnlineOrderPaymentStatus({
    market: req.context.market,
    paymentId,
  });

  return sendSuccess<PublicOnlineOrderPaymentStatusDto>(res, status);
}

export async function retryOnlineOrderPaymentController(
  req: Request,
  res: Response,
) {
  const idempotencyKey = req.header("Idempotency-Key")?.trim();

  if (!idempotencyKey) {
    throw new ValidationError("Idempotency-Key header is required.", [
      { path: "Idempotency-Key", message: "Header is required." },
    ]);
  }

  const { paymentId } =
    requireValidatedParams<PublicOnlineOrderPaymentParams>(req);
  const intent = await retryOnlineOrderPayment({
    market: req.context.market,
    paymentId,
    idempotencyKey,
  });

  return sendSuccess<PublicPaymentIntentDto>(res, intent, { statusCode: 201 });
}

export async function placeOnlineOrderAsHandoffController(
  req: Request,
  res: Response,
) {
  const { paymentId } =
    requireValidatedParams<PublicOnlineOrderPaymentParams>(req);
  const { order, isGuest } = await placeOnlineOrderAsHandoff({
    market: req.context.market,
    paymentId,
  });

  // Guest orders need the tracking cookie so the customer can follow the order,
  // mirroring the direct guest checkout path.
  if (isGuest && !req.authorization) {
    const cookie = createGuestTrackingCookie(order.publicId);
    res.cookie(cookie.name, cookie.value, cookie.options);
  }

  return sendSuccess<PublicOrderCreateDto>(res, order, { statusCode: 201 });
}

export async function paymentWebhookController(req: Request, res: Response) {
  const { provider } = requireValidatedParams<PaymentWebhookProviderParams>(req);
  const signature =
    provider === "stripe"
      ? req.header("stripe-signature")
      : req.header("x-razorpay-signature");

  if (!signature) {
    throw new ValidationError("Payment webhook signature is required.", [
      { path: "signature", message: "Signature header is required." },
    ]);
  }

  const event = await handlePaymentWebhook({
    market: req.context.market,
    provider,
    rawBody: req.body,
    signature,
  });

  return sendSuccess<NormalizedWebhookEvent>(res, event);
}

export async function refundPaymentController(req: Request, res: Response) {
  const idempotencyKey = req.header("Idempotency-Key")?.trim();

  if (!idempotencyKey) {
    throw new ValidationError("Idempotency-Key header is required.", [
      { path: "Idempotency-Key", message: "Header is required." },
    ]);
  }

  const authorization = requireAuthorization(req);
  const body = requireValidatedBody<PaymentRefundRequest>(req);
  const refund = await refundPayment({
    market: req.context.market,
    body,
    idempotencyKey,
    actorUserId: authorization.user.id,
  });

  return sendSuccess<PaymentRefundDto>(res, refund, { statusCode: 201 });
}
