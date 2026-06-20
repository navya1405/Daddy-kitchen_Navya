import type { MarketRuntimeConfig } from "@repo/config";
import { Prisma, prisma, type Market } from "@repo/db";
import type {
  NormalizedWebhookEvent,
  PaymentRefundDto,
  PaymentRefundRequest,
  PublicPaymentIntentDto,
  PublicPaymentIntentRequest,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import {
  notifyPaymentFailed,
  notifyPaymentSucceeded,
  notifyRefundCreated,
  notifyRefundStatusChanged,
} from "@/modules/notifications/notification-events.js";

import { resolvePaymentGateway } from "./gateways/resolve-gateway.js";
import type { PaymentGateway } from "./gateways/gateway.types.js";

type PaymentIntentOrder = Prisma.OrderGetPayload<{
  include: { payments: { orderBy: { createdAt: "asc" } } };
}>;

type WebhookPayment = Prisma.PaymentGetPayload<{
  include: { order: true };
}>;

export function getActivePaymentGateway(
  market: MarketRuntimeConfig,
): PaymentGateway {
  return resolvePaymentGateway(market);
}

function metadataRecord(value: Prisma.JsonValue | null): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
}

function gatewayMetadata(input: {
  payment: PaymentIntentOrder["payments"][number];
  orderPublicId: string;
}): Record<string, string> {
  return Object.entries({
    ...metadataRecord(input.payment.metadata),
    orderPublicId: input.orderPublicId,
  }).reduce<Record<string, string>>((metadata, [key, value]) => {
    if (value !== undefined && value !== null) {
      metadata[key] = String(value);
    }

    return metadata;
  }, {});
}

function findReusablePayment(input: {
  order: PaymentIntentOrder;
  body: PublicPaymentIntentRequest;
}) {
  return input.order.payments.find(
    (payment) =>
      payment.status === "pending" &&
      payment.type === input.body.paymentType &&
      payment.amountMinor === input.body.amountMinor &&
      payment.currencyCode === input.body.currencyCode,
  );
}

async function findPaymentForWebhook(
  event: NormalizedWebhookEvent,
): Promise<WebhookPayment | null> {
  if (event.paymentId) {
    const payment = await prisma.payment.findUnique({
      where: { id: event.paymentId },
      include: { order: true },
    });

    if (payment) {
      return payment;
    }
  }

  return prisma.payment.findFirst({
    where: { gatewayReference: event.providerRef },
    include: { order: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createGatewayPaymentIntent(input: {
  market: MarketRuntimeConfig;
  body: PublicPaymentIntentRequest;
  idempotencyKey: string;
}): Promise<PublicPaymentIntentDto> {
  const { market, body, idempotencyKey } = input;
  const gateway = getActivePaymentGateway(market);
  const order = await prisma.order.findFirst({
    where: {
      publicId: body.orderPublicId,
      market: market.market as Market,
    },
    include: { payments: { orderBy: { createdAt: "asc" } } },
  });

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  if (body.amountMinor > order.balanceDueMinor) {
    throw new ValidationError("Payment amount exceeds the order balance due.", [
      {
        path: "amountMinor",
        message: "Payment amount must not exceed the order balance due.",
      },
    ]);
  }

  const existingPayment = findReusablePayment({ order, body });
  const payment = existingPayment
    ? await prisma.payment.update({
        where: { id: existingPayment.id },
        data: {
          gateway: gateway.provider,
          metadata: {
            ...metadataRecord(existingPayment.metadata),
            originalGateway: existingPayment.gateway,
          },
        },
      })
    : await prisma.payment.create({
        data: {
          orderId: order.id,
          type: body.paymentType,
          status: "pending",
          gateway: gateway.provider,
          amountMinor: body.amountMinor,
          currencyCode: body.currencyCode,
          metadata: { source: "payment_intent_endpoint" },
        },
      });

  const result = await gateway.createIntent({
    orderId: order.id,
    paymentId: payment.id,
    paymentType: body.paymentType,
    amountMinor: body.amountMinor,
    currencyCode: body.currencyCode,
    market: market.market,
    idempotencyKey,
    metadata: gatewayMetadata({ payment, orderPublicId: order.publicId }),
  });

  await prisma.payment.update({
    where: { id: payment.id },
    data: { gatewayReference: result.providerRef },
  });

  return {
    paymentId: payment.id,
    provider: gateway.provider,
    providerRef: result.providerRef,
    clientSecret: result.clientSecret,
    redirectUrl: result.redirectUrl,
  };
}

export async function handlePaymentWebhook(input: {
  market: MarketRuntimeConfig;
  provider: string;
  rawBody: Buffer;
  signature: string;
}): Promise<NormalizedWebhookEvent> {
  const gateway = getActivePaymentGateway(input.market);

  if (input.provider !== gateway.provider) {
    throw new ValidationError("Webhook provider does not match active market.", [
      {
        path: "provider",
        message: "Provider must match the active market payment provider.",
      },
    ]);
  }

  const event = gateway.verifyWebhook(input.rawBody, input.signature);
  const payment = await findPaymentForWebhook(event);

  if (!payment) {
    return event;
  }

  switch (event.kind) {
    case "succeeded":
      await markPaymentSucceeded(payment, event);
      break;
    case "failed":
      await markPaymentFailed(payment, event);
      break;
    case "refunded":
      await markPaymentRefunded(payment, event);
      break;
  }

  return event;
}

async function markPaymentSucceeded(
  payment: WebhookPayment,
  event: NormalizedWebhookEvent,
) {
  if (payment.status === "completed" || payment.externalReference === event.id) {
    return;
  }

  const paidAmount = Math.min(event.amountMinor ?? payment.amountMinor, payment.amountMinor);
  const newPaidMinor = payment.order.paidMinor + paidAmount;
  const newBalanceDueMinor = Math.max(0, payment.order.balanceDueMinor - paidAmount);

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "completed",
        failureCode: null,
        failureMessage: null,
        externalReference: event.id,
        paidAt: new Date(),
      },
    });

    await tx.order.update({
      where: { id: payment.orderId },
      data: {
        paidMinor: newPaidMinor,
        balanceDueMinor: newBalanceDueMinor,
        statusLogs: {
          create: {
            status: payment.order.status,
            note: "Online payment succeeded.",
            metadata: {
              source: "payment_webhook",
              provider: event.provider,
              eventId: event.id,
              paymentId: payment.id,
              amountMinor: paidAmount,
            },
          },
        },
      },
    });
  });

  void notifyPaymentSucceeded({
    market: payment.order.market,
    paymentId: payment.id,
    amountMinor: paidAmount,
    remainingBalanceMinor: newBalanceDueMinor,
    eventId: event.id,
  });
}

async function markPaymentFailed(
  payment: WebhookPayment,
  event: NormalizedWebhookEvent,
) {
  if (payment.status === "completed" || payment.externalReference === event.id) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "failed",
        failureCode: event.failureCode ?? null,
        failureMessage: event.failureMessage ?? null,
        externalReference: event.id,
      },
    });

    await tx.orderStatusLog.create({
      data: {
        orderId: payment.orderId,
        status: payment.order.status,
        note: "Online payment failed.",
        metadata: {
          source: "payment_webhook",
          provider: event.provider,
          eventId: event.id,
          paymentId: payment.id,
          failureCode: event.failureCode,
          failureMessage: event.failureMessage,
        },
      },
    });
  });

  void notifyPaymentFailed({
    market: payment.order.market,
    paymentId: payment.id,
    amountMinor: event.amountMinor ?? payment.amountMinor,
    eventId: event.id,
    failureMessage: event.failureMessage ?? null,
  });
}

async function markPaymentRefunded(
  payment: WebhookPayment,
  event: NormalizedWebhookEvent,
) {
  if (payment.status === "refunded" || payment.externalReference === event.id) {
    return;
  }

  const refundAmount = event.amountMinor ?? 0;
  const isFullRefund = refundAmount >= payment.amountMinor;

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: isFullRefund ? "refunded" : payment.status,
        externalReference: event.id,
        refundedAt: isFullRefund ? new Date() : payment.refundedAt,
      },
    });

    await tx.orderStatusLog.create({
      data: {
        orderId: payment.orderId,
        status: payment.order.status,
        note: "Online payment refund event received.",
        metadata: {
          source: "payment_webhook",
          provider: event.provider,
          eventId: event.id,
          paymentId: payment.id,
          amountMinor: refundAmount,
          fullRefund: isFullRefund,
        },
      },
    });
  });

  const refund = await prisma.refund.findFirst({
    where: {
      paymentId: payment.id,
      gatewayReference: event.providerRef,
    },
    orderBy: { createdAt: "desc" },
  });

  if (refund) {
    void notifyRefundStatusChanged({
      market: payment.order.market,
      refundId: refund.id,
      status: "completed",
      eventId: event.providerRef,
    });
  }
}

export async function refundPayment(input: {
  market: MarketRuntimeConfig;
  body: PaymentRefundRequest;
  idempotencyKey: string;
  actorUserId?: string | null;
}): Promise<PaymentRefundDto> {
  const gateway = getActivePaymentGateway(input.market);
  const payment = await prisma.payment.findUnique({
    where: { id: input.body.paymentId },
    include: { order: true },
  });

  if (!payment) {
    throw new NotFoundError("Payment not found.");
  }

  if (payment.order.market !== input.market.market) {
    throw new NotFoundError("Payment not found.");
  }

  if (payment.status !== "completed" || !payment.gatewayReference) {
    throw new ConflictError("Only completed gateway payments can be refunded.");
  }

  if (input.body.amountMinor > payment.amountMinor) {
    throw new ValidationError("Refund amount exceeds the payment amount.", [
      {
        path: "amountMinor",
        message: "Refund amount must not exceed the payment amount.",
      },
    ]);
  }

  const refund = await prisma.refund.create({
    data: {
      paymentId: payment.id,
      orderId: payment.orderId,
      createdByUserId: input.actorUserId ?? null,
      status: "pending",
      amountMinor: input.body.amountMinor,
      reason: input.body.reason ?? null,
    },
  });

  void notifyRefundCreated({
    market: input.market.market as Market,
    refundId: refund.id,
    eventId: input.idempotencyKey,
  });

  const result = await gateway.refund({
    paymentId: payment.id,
    providerRef: payment.gatewayReference,
    amountMinor: input.body.amountMinor,
    currencyCode: payment.currencyCode,
    reason: input.body.reason,
    idempotencyKey: input.idempotencyKey,
    metadata: { refundId: refund.id, orderId: payment.orderId },
  });

  await prisma.refund.update({
    where: { id: refund.id },
    data: {
      status: result.status,
      gatewayReference: result.providerRef,
      processedAt: result.status === "completed" ? new Date() : null,
    },
  });

  void notifyRefundStatusChanged({
    market: input.market.market as Market,
    refundId: refund.id,
    status: result.status,
    eventId: result.providerRef,
  });

  return result;
}
