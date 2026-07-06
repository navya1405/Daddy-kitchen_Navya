import type { MarketRuntimeConfig } from "@repo/config";
import { Prisma, prisma, type Market } from "@repo/db";
import type {
  NormalizedWebhookEvent,
  PublicOnlineOrderPaymentIntentRequest,
  PublicOnlineOrderPaymentStatusDto,
  PaymentRefundDto,
  PaymentRefundRequest,
  PublicOrderCreateDto,
  PublicOrderCreateRequest,
  PublicPaymentIntentDto,
  PublicPaymentIntentRequest,
} from "@repo/shared";
import { PublicOrderCreateRequestSchema } from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import { logger } from "@/lib/logger.js";
import {
  notifyPaymentFailed,
  notifyPaymentSucceeded,
  notifyRefundCreated,
  notifyRefundStatusChanged,
} from "@/modules/notifications/notification-events.js";
import {
  findGiftCardPurchaseForWebhook,
  fulfillGiftCardPurchase,
  markGiftCardPurchaseFailed,
} from "@/modules/gift-cards/gift-cards.service.js";
import { readAuthorizationContextForUser } from "@/modules/auth/authorization.service.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { quoteCheckoutForOrder } from "@/modules/checkout/checkout.service.js";
import {
  createCustomerOrder,
  orderRequestWithSavedAddress,
  resolveSavedAddressForOrder,
} from "@/modules/orders/orders.service.js";
import { assertPaymentMethodAllowed } from "@/modules/payment/payment-policy.js";

import { resolvePaymentGateway } from "./gateways/resolve-gateway.js";
import type { PaymentGateway } from "./gateways/gateway.types.js";

type PaymentIntentOrder = Prisma.OrderGetPayload<{
  include: { payments: { orderBy: { createdAt: "asc" } } };
}>;

type WebhookPayment = Prisma.PaymentGetPayload<{
  include: { order: true };
}>;

type RefundPayment = Prisma.PaymentGetPayload<{
  include: {
    refunds: true;
    order: {
      include: {
        payments: {
          include: { refunds: true; giftCardEntries: true };
        };
      };
    };
  };
}>;

export type PaymentReconciliationResult = {
  checked: number;
  completed: number;
  failed: number;
  skipped: number;
  errors: number;
};

const PAYMENT_RECONCILIATION_BATCH_SIZE = 25;
const PAYMENT_RECONCILIATION_MIN_AGE_MS = 2 * 60 * 1000;

export function getActivePaymentGateway(
  market: MarketRuntimeConfig,
): PaymentGateway {
  return resolvePaymentGateway(market);
}

function metadataRecord(
  value: Prisma.JsonValue | null,
): Record<string, unknown> {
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

function nonFailedRefundedMinor(
  refunds: Array<{ status: string; amountMinor: number }>,
) {
  return refunds.reduce(
    (total, refund) =>
      total + (refund.status === "failed" ? 0 : refund.amountMinor),
    0,
  );
}

function refundableMinor(payment: {
  amountMinor: number;
  refunds: RefundPayment["refunds"];
}) {
  return Math.max(
    0,
    payment.amountMinor - nonFailedRefundedMinor(payment.refunds),
  );
}

function getGiftCardId(
  payment: RefundPayment["order"]["payments"][number],
): string | null {
  const metadata = metadataRecord(payment.metadata);
  const metadataGiftCardId = metadata.giftCardId;

  if (typeof metadataGiftCardId === "string") {
    return metadataGiftCardId;
  }

  return payment.giftCardEntries[0]?.giftCardId ?? null;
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

async function routeGiftCardPurchaseWebhook(
  event: NormalizedWebhookEvent,
): Promise<boolean> {
  if (event.kind !== "succeeded" && event.kind !== "failed") {
    return false;
  }

  const purchase = await findGiftCardPurchaseForWebhook(event.providerRef);

  if (!purchase) {
    return false;
  }

  if (event.kind === "succeeded") {
    await fulfillGiftCardPurchase(purchase, event);
  } else {
    await markGiftCardPurchaseFailed(purchase, event);
  }

  return true;
}

function onlineOrderMetadata(input: { id: string }): Record<string, string> {
  return {
    source: "online_order_checkout",
    onlineOrderPaymentIntentId: input.id,
  };
}

function paymentAmountMinorForQuote(
  quote: Awaited<ReturnType<typeof quoteCheckoutForOrder>>,
): number {
  return quote.preOrder?.payNowMinor ?? quote.totals.balanceDueMinor;
}

async function createOrderFromOnlinePayment(
  intent: Prisma.OnlineOrderPaymentIntentGetPayload<object>,
  event: NormalizedWebhookEvent,
): Promise<{ orderPublicId: string; orderId: string }> {
  const body = PublicOrderCreateRequestSchema.parse(intent.requestJson);
  const authorization = intent.userId
    ? await readAuthorizationContextForUser(intent.userId, intent.market)
    : null;
  const order = await createCustomerOrder({
    market: intent.market,
    body,
    idempotencyKey: `online-payment:${intent.id}:order`,
    authorization,
    confirmedOnlinePayment: {
      provider: event.provider,
      providerRef: event.providerRef,
      eventId: event.id,
      amountMinor: event.amountMinor ?? intent.amountMinor,
      instrument: event.instrument ?? null,
    },
  });
  const created = await prisma.order.findUniqueOrThrow({
    where: { publicId: order.publicId },
    select: { id: true, publicId: true },
  });

  return { orderId: created.id, orderPublicId: created.publicId };
}

async function findOnlineOrderPaymentIntentForWebhook(
  event: NormalizedWebhookEvent,
) {
  if (event.paymentId) {
    const intent = await prisma.onlineOrderPaymentIntent.findUnique({
      where: { id: event.paymentId },
    });

    if (intent) return intent;
  }

  return prisma.onlineOrderPaymentIntent.findFirst({
    where: { gatewayReference: event.providerRef },
    orderBy: { createdAt: "desc" },
  });
}

async function applyOnlineOrderPaymentEvent(
  event: NormalizedWebhookEvent,
): Promise<boolean> {
  if (event.kind !== "succeeded" && event.kind !== "failed") return false;

  const intent = await findOnlineOrderPaymentIntentForWebhook(event);

  if (!intent) return false;

  if (event.kind === "failed") {
    await prisma.onlineOrderPaymentIntent.update({
      where: { id: intent.id },
      data: {
        status: "failed",
        externalReference: event.id,
        failureCode: event.failureCode ?? null,
        failureMessage: event.failureMessage ?? null,
      },
    });
    return true;
  }

  // An order already linked to this intent (online-confirmed or placed via the
  // handoff fallback) means the work is done. Bail before creating a duplicate.
  if (intent.orderId) return true;

  const created = await createOrderFromOnlinePayment(intent, event);
  await prisma.onlineOrderPaymentIntent.update({
    where: { id: intent.id },
    data: {
      status: "completed",
      orderId: created.orderId,
      externalReference: event.id,
      paidAt: new Date(),
      failureCode: null,
      failureMessage: null,
    },
  });

  return true;
}

export async function createOnlineOrderPaymentIntent(input: {
  market: MarketRuntimeConfig;
  body: PublicOnlineOrderPaymentIntentRequest;
  idempotencyKey: string;
  userId?: string | null;
  authorization?: AuthorizationContext | null;
}): Promise<PublicPaymentIntentDto> {
  const { market, body, idempotencyKey, authorization } = input;
  const gateway = getActivePaymentGateway(market);

  if (body.order.paymentMethod !== "online") {
    throw new ValidationError("Payment method must be online.", [
      { path: "order.paymentMethod", message: "Select online payment." },
    ]);
  }

  const savedAddress = await resolveSavedAddressForOrder({
    market: market.market as Market,
    savedAddressId: body.order.savedAddressId,
    authorization,
  });
  const quoteBody = orderRequestWithSavedAddress(body.order, savedAddress);
  const quote = await quoteCheckoutForOrder(market.market as Market, quoteBody, {
    userId: input.userId ?? null,
  });

  if (!quote.canPlaceOrder) {
    throw new ValidationError("Order cannot be paid with the current cart.", [
      ...quote.cart.unavailableItems.map((item) => ({
        path: `order.items.${item.menuItemId}`,
        message: item.reason,
      })),
      ...quote.warnings.map((message) => ({ path: "order", message })),
    ]);
  }

  assertPaymentMethodAllowed({
    settings: quote.outlet.paymentSettings,
    method: "online",
    fulfillmentType: body.order.fulfillmentType,
    isGuest: !authorization,
  });

  const amountMinor = paymentAmountMinorForQuote(quote);

  if (amountMinor <= 0) {
    throw new ValidationError("No online payment is due for this order.", [
      { path: "order.paymentMethod", message: "No online payment is due." },
    ]);
  }

  const existing = await prisma.onlineOrderPaymentIntent.findUnique({
    where: {
      market_idempotencyKey: {
        market: market.market as Market,
        idempotencyKey,
      },
    },
  });

  if (existing?.gatewayReference) {
    return {
      paymentId: existing.id,
      provider: gateway.provider,
      providerRef: existing.gatewayReference,
      clientSecret: existing.clientSecret ?? undefined,
    };
  }

  const intent =
    existing ??
    (await prisma.onlineOrderPaymentIntent.create({
      data: {
        userId: input.userId ?? null,
        market: market.market as Market,
        status: "pending",
        gateway: gateway.provider,
        amountMinor,
        currencyCode: quote.currencyCode,
        requestJson: body.order as unknown as Prisma.InputJsonValue,
        idempotencyKey,
      },
    }));

  const result = await gateway.createIntent({
    paymentId: intent.id,
    paymentType: quote.preOrder?.payNowMinor ? "advance" : "full",
    amountMinor,
    currencyCode: quote.currencyCode,
    market: market.market,
    idempotencyKey,
    metadata: onlineOrderMetadata(intent),
  });

  await prisma.onlineOrderPaymentIntent.update({
    where: { id: intent.id },
    data: {
      gatewayReference: result.providerRef,
      clientSecret: result.clientSecret ?? null,
    },
  });

  return {
    paymentId: intent.id,
    provider: gateway.provider,
    providerRef: result.providerRef,
    clientSecret: result.clientSecret,
    redirectUrl: result.redirectUrl,
  };
}

export async function getOnlineOrderPaymentStatus(input: {
  market: MarketRuntimeConfig;
  paymentId: string;
}): Promise<PublicOnlineOrderPaymentStatusDto> {
  const intent = await prisma.onlineOrderPaymentIntent.findFirst({
    where: { id: input.paymentId, market: input.market.market as Market },
  });

  if (!intent) throw new NotFoundError("Payment intent not found.");

  const order = intent.orderId
    ? await prisma.order.findUnique({
        where: { id: intent.orderId },
        select: { publicId: true },
      })
    : null;

  // Offer a handoff fallback only while no order exists yet. Derived from the
  // stored checkout snapshot's fulfillment type.
  const parsedOrder = PublicOrderCreateRequestSchema.safeParse(
    intent.requestJson,
  );
  const handoffMethod =
    !order && parsedOrder.success
      ? handoffMethodForFulfillment(parsedOrder.data.fulfillmentType)
      : null;

  return {
    paymentId: intent.id,
    status: intent.status === "refunded" ? "completed" : intent.status,
    orderPublicId: order?.publicId ?? null,
    failureMessage: intent.failureMessage,
    amountMinor: intent.amountMinor,
    currencyCode: intent.currencyCode,
    handoffMethod,
  };
}

// Handoff payment method for a given fulfillment type. Mirrors the checkout
// form rule (`cod` for delivery, `pay_at_pickup` for pickup). Isolated here so
// that when an outlet-level payment policy lands, only this resolver changes.
function handoffMethodForFulfillment(
  fulfillmentType: PublicOrderCreateRequest["fulfillmentType"],
): "cod" | "pay_at_pickup" {
  return fulfillmentType === "delivery" ? "cod" : "pay_at_pickup";
}

// Re-attempt a failed online payment. Reuses the stored checkout snapshot and
// creates a fresh intent (re-quoted, so price/availability drift is caught).
export async function retryOnlineOrderPayment(input: {
  market: MarketRuntimeConfig;
  paymentId: string;
  idempotencyKey: string;
}): Promise<PublicPaymentIntentDto> {
  const intent = await prisma.onlineOrderPaymentIntent.findFirst({
    where: { id: input.paymentId, market: input.market.market as Market },
  });

  if (!intent) throw new NotFoundError("Payment intent not found.");

  if (intent.orderId || intent.status === "completed") {
    throw new ValidationError("This payment has already been completed.", [
      { path: "paymentId", message: "Payment already completed." },
    ]);
  }

  const order = PublicOrderCreateRequestSchema.parse(intent.requestJson);
  const authorization = intent.userId
    ? await readAuthorizationContextForUser(intent.userId, intent.market)
    : null;

  return createOnlineOrderPaymentIntent({
    market: input.market,
    body: { order },
    idempotencyKey: input.idempotencyKey,
    userId: intent.userId,
    authorization,
  });
}

// Abandon a failed online payment and place the order as a handoff payment
// (cash on delivery / pay at pickup) instead. Idempotent per intent.
export async function placeOnlineOrderAsHandoff(input: {
  market: MarketRuntimeConfig;
  paymentId: string;
}): Promise<{ order: PublicOrderCreateDto; isGuest: boolean }> {
  const intent = await prisma.onlineOrderPaymentIntent.findFirst({
    where: { id: input.paymentId, market: input.market.market as Market },
  });

  if (!intent) throw new NotFoundError("Payment intent not found.");

  if (intent.orderId || intent.status === "completed") {
    throw new ValidationError("This payment has already been completed.", [
      { path: "paymentId", message: "Payment already completed." },
    ]);
  }

  const snapshot = PublicOrderCreateRequestSchema.parse(intent.requestJson);
  const body: PublicOrderCreateRequest = {
    ...snapshot,
    paymentMethod: handoffMethodForFulfillment(snapshot.fulfillmentType),
  };
  const authorization = intent.userId
    ? await readAuthorizationContextForUser(intent.userId, intent.market)
    : null;

  const order = await createCustomerOrder({
    market: intent.market,
    body,
    idempotencyKey: `online-fallback:${intent.id}:handoff`,
    authorization,
  });

  // Link the handoff order to the intent so a late online-success webhook
  // cannot create a second order for the same checkout.
  const created = await prisma.order.findUnique({
    where: { publicId: order.publicId },
    select: { id: true },
  });

  if (created) {
    await prisma.onlineOrderPaymentIntent.updateMany({
      where: { id: intent.id, orderId: null },
      data: { orderId: created.id },
    });
  }

  return { order, isGuest: !intent.userId };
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
    throw new ValidationError(
      "Webhook provider does not match active market.",
      [
        {
          path: "provider",
          message: "Provider must match the active market payment provider.",
        },
      ],
    );
  }

  const event = gateway.verifyWebhook(input.rawBody, input.signature);

  await applyPaymentEvent(event);

  return event;
}

export async function reconcilePendingPayments(input: {
  market: MarketRuntimeConfig;
}): Promise<PaymentReconciliationResult> {
  const gateway = getActivePaymentGateway(input.market);
  const result: PaymentReconciliationResult = {
    checked: 0,
    completed: 0,
    failed: 0,
    skipped: 0,
    errors: 0,
  };

  if (!gateway.getPaymentStatus) {
    return result;
  }

  const pendingPayments = await prisma.payment.findMany({
    where: {
      status: "pending",
      gateway: gateway.provider,
      gatewayReference: { not: null },
      order: { market: input.market.market as Market },
      createdAt: {
        lt: new Date(Date.now() - PAYMENT_RECONCILIATION_MIN_AGE_MS),
      },
    },
    orderBy: { createdAt: "asc" },
    take: PAYMENT_RECONCILIATION_BATCH_SIZE,
  });

  for (const payment of pendingPayments) {
    if (!payment.gatewayReference) {
      result.skipped += 1;
      continue;
    }

    try {
      const event = await gateway.getPaymentStatus({
        providerRef: payment.gatewayReference,
      });
      result.checked += 1;

      if (event.kind === "ignored") {
        result.skipped += 1;
        continue;
      }

      const applied = await applyPaymentEvent(event);

      if (!applied) {
        result.skipped += 1;
        continue;
      }

      if (event.kind === "succeeded") {
        result.completed += 1;
      } else if (event.kind === "failed") {
        result.failed += 1;
      }
    } catch (error) {
      result.errors += 1;
      logger.warn(
        {
          event: "payment.reconciliation_payment_failed",
          paymentId: payment.id,
          gatewayReference: payment.gatewayReference,
          provider: gateway.provider,
          err: error,
        },
        "payment.reconciliation_payment_failed",
      );
    }
  }

  const pendingOnlineOrderIntents = await prisma.onlineOrderPaymentIntent.findMany({
    where: {
      status: "pending",
      gateway: gateway.provider,
      gatewayReference: { not: null },
      market: input.market.market as Market,
      createdAt: {
        lt: new Date(Date.now() - PAYMENT_RECONCILIATION_MIN_AGE_MS),
      },
    },
    orderBy: { createdAt: "asc" },
    take: PAYMENT_RECONCILIATION_BATCH_SIZE,
  });

  for (const intent of pendingOnlineOrderIntents) {
    if (!intent.gatewayReference) {
      result.skipped += 1;
      continue;
    }

    try {
      const event = await gateway.getPaymentStatus({
        providerRef: intent.gatewayReference,
      });
      result.checked += 1;

      if (event.kind === "ignored") {
        result.skipped += 1;
        continue;
      }

      const applied = await applyPaymentEvent(event);

      if (!applied) {
        result.skipped += 1;
        continue;
      }

      if (event.kind === "succeeded") {
        result.completed += 1;
      } else if (event.kind === "failed") {
        result.failed += 1;
      }
    } catch (error) {
      result.errors += 1;
      logger.warn(
        {
          event: "payment.reconciliation_online_order_failed",
          paymentIntentId: intent.id,
          gatewayReference: intent.gatewayReference,
          provider: gateway.provider,
          err: error,
        },
        "payment.reconciliation_online_order_failed",
      );
    }
  }

  return result;
}

async function applyPaymentEvent(
  event: NormalizedWebhookEvent,
): Promise<boolean> {
  if (event.kind === "ignored") {
    return false;
  }

  const payment = await findPaymentForWebhook(event);

  if (!payment) {
    // No order-bound payment matches. Decoupled flows create their real records
    // only after provider confirmation.
    if (await routeGiftCardPurchaseWebhook(event)) return true;
    if (await applyOnlineOrderPaymentEvent(event)) return true;
    return false;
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

  return true;
}

async function markPaymentSucceeded(
  payment: WebhookPayment,
  event: NormalizedWebhookEvent,
) {
  if (
    payment.status === "completed" ||
    payment.externalReference === event.id
  ) {
    return;
  }

  const paidAmount = Math.min(
    event.amountMinor ?? payment.amountMinor,
    payment.amountMinor,
  );
  const newPaidMinor = payment.order.paidMinor + paidAmount;
  const newBalanceDueMinor = Math.max(
    0,
    payment.order.balanceDueMinor - paidAmount,
  );
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "completed",
        failureCode: null,
        failureMessage: null,
        externalReference: event.id,
        paidAt: new Date(),
        ...(event.instrument
          ? {
              metadata: {
                ...metadataRecord(payment.metadata),
                instrument: event.instrument,
              },
            }
          : {}),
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
  if (
    payment.status === "completed" ||
    payment.externalReference === event.id
  ) {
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
  if (payment.externalReference === event.id) {
    return;
  }

  const refundAmount = event.amountMinor ?? 0;
  const isFullRefund = refundAmount >= payment.amountMinor;
  const refundStatus = event.refundStatus ?? "completed";
  const refundIdentifiers = [
    ...(event.refundId ? [{ id: event.refundId }] : []),
    ...(event.refundProviderRef
      ? [{ gatewayReference: event.refundProviderRef }]
      : []),
  ];

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status:
          refundStatus === "completed" && isFullRefund
            ? "refunded"
            : payment.status,
        externalReference: event.id,
        refundedAt:
          refundStatus === "completed" && isFullRefund
            ? new Date()
            : payment.refundedAt,
      },
    });

    if (refundIdentifiers.length > 0) {
      await tx.refund.updateMany({
        where: {
          paymentId: payment.id,
          OR: refundIdentifiers,
        },
        data: {
          status: refundStatus,
          gatewayReference: event.refundProviderRef ?? event.providerRef,
          failureCode: event.failureCode ?? null,
          failureMessage: event.failureMessage ?? null,
          processedAt: refundStatus === "completed" ? new Date() : null,
        },
      });
    }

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
          refundId: event.refundId,
          refundProviderRef: event.refundProviderRef,
          amountMinor: refundAmount,
          fullRefund: isFullRefund,
        },
      },
    });
  });

  const refund = await prisma.refund.findFirst({
    where: {
      paymentId: payment.id,
      OR: [
        ...(event.refundId ? [{ id: event.refundId }] : []),
        ...(event.refundProviderRef
          ? [{ gatewayReference: event.refundProviderRef }]
          : []),
        { gatewayReference: event.providerRef },
      ],
    },
    orderBy: { createdAt: "desc" },
  });

  if (refund) {
    void notifyRefundStatusChanged({
      market: payment.order.market,
      refundId: refund.id,
      status: refundStatus,
      eventId: event.refundProviderRef ?? event.providerRef,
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
    include: {
      refunds: true,
      order: {
        include: {
          payments: {
            where: { type: "gift_card", status: "completed" },
            include: { refunds: true, giftCardEntries: true },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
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

  const gatewayRefundableMinor = refundableMinor(payment);
  const giftCardPayments = payment.order.payments;
  const giftCardRefundableMinor = giftCardPayments.reduce(
    (total, giftCardPayment) => total + refundableMinor(giftCardPayment),
    0,
  );
  const totalRefundableMinor = gatewayRefundableMinor + giftCardRefundableMinor;

  if (input.body.amountMinor > totalRefundableMinor) {
    throw new ValidationError(
      "Refund amount exceeds the refundable paid amount.",
      [
        {
          path: "amountMinor",
          message:
            "Refund amount must not exceed the remaining refundable amount.",
        },
      ],
    );
  }

  const gatewayAmountMinor = Math.min(
    input.body.amountMinor,
    gatewayRefundableMinor,
  );
  const giftCardAmountMinor = input.body.amountMinor - gatewayAmountMinor;
  let result: PaymentRefundDto | null = null;
  const refundNotifications: Array<{
    refundId: string;
    status: PaymentRefundDto["status"];
    eventId: string;
  }> = [];

  if (gatewayAmountMinor > 0) {
    const refund = await prisma.refund.create({
      data: {
        paymentId: payment.id,
        orderId: payment.orderId,
        createdByUserId: input.actorUserId ?? null,
        status: "initiated",
        amountMinor: gatewayAmountMinor,
        reason: input.body.reason ?? null,
        attemptCount: 1,
        lastAttemptAt: new Date(),
        idempotencyKey: input.idempotencyKey,
      },
    });

    void notifyRefundCreated({
      market: input.market.market as Market,
      refundId: refund.id,
      eventId: input.idempotencyKey,
    });

    try {
      result = await gateway.refund({
        paymentId: payment.id,
        providerRef: payment.gatewayReference,
        amountMinor: gatewayAmountMinor,
        currencyCode: payment.currencyCode,
        reason: input.body.reason,
        idempotencyKey: input.idempotencyKey,
        metadata: { refundId: refund.id, orderId: payment.orderId },
      });
    } catch (error) {
      await prisma.refund.update({
        where: { id: refund.id },
        data: {
          status: "failed",
          failureCode: error instanceof Error ? error.name : "REFUND_FAILED",
          failureMessage:
            error instanceof Error ? error.message : "Refund processing failed.",
          nextAttemptAt: null,
        },
      });
      throw error;
    }

    await prisma.refund.update({
      where: { id: refund.id },
      data: {
        status: result.status,
        gatewayReference: result.providerRef,
        processedAt: result.status === "completed" ? new Date() : null,
      },
    });

    refundNotifications.push({
      refundId: refund.id,
      status: result.status,
      eventId: result.providerRef,
    });
  }

  if (giftCardAmountMinor > 0) {
    const giftCardRefunds = await refundGiftCardPortion({
      payment,
      amountMinor: giftCardAmountMinor,
      reason: input.body.reason,
      actorUserId: input.actorUserId,
    });

    for (const refund of giftCardRefunds) {
      void notifyRefundCreated({
        market: input.market.market as Market,
        refundId: refund.refundId,
        eventId: input.idempotencyKey,
      });
      refundNotifications.push(refund);
    }
  }

  for (const notification of refundNotifications) {
    void notifyRefundStatusChanged({
      market: input.market.market as Market,
      refundId: notification.refundId,
      status: notification.status,
      eventId: notification.eventId,
    });
  }

  return (
    result ?? {
      providerRef: `gift-card:${payment.orderId}`,
      status: "completed",
    }
  );
}

async function refundGiftCardPortion(input: {
  payment: RefundPayment;
  amountMinor: number;
  reason?: string;
  actorUserId?: string | null;
}): Promise<Array<{ refundId: string; status: "completed"; eventId: string }>> {
  let remainingMinor = input.amountMinor;
  const refunds: Array<{
    refundId: string;
    status: "completed";
    eventId: string;
  }> = [];

  await prisma.$transaction(async (tx) => {
    for (const giftCardPayment of input.payment.order.payments) {
      if (remainingMinor <= 0) break;

      const amountMinor = Math.min(
        remainingMinor,
        refundableMinor(giftCardPayment),
      );
      if (amountMinor <= 0) continue;

      const giftCardId = getGiftCardId(giftCardPayment);
      if (!giftCardId) {
        throw new ConflictError(
          "Gift card payment is missing refund metadata.",
        );
      }

      const giftCard = await tx.giftCard.findFirst({
        where: { id: giftCardId },
        select: { id: true, code: true, currentBalanceMinor: true },
      });

      if (!giftCard) {
        throw new ConflictError("Gift card for refund was not found.");
      }

      const balanceAfterMinor = giftCard.currentBalanceMinor + amountMinor;
      const refund = await tx.refund.create({
        data: {
          paymentId: giftCardPayment.id,
          orderId: input.payment.orderId,
          createdByUserId: input.actorUserId ?? null,
          status: "completed",
          amountMinor,
          reason: input.reason ?? null,
          gatewayReference: `gift-card:${giftCard.id}`,
          processedAt: new Date(),
        },
      });

      await tx.giftCard.update({
        where: { id: giftCard.id },
        data: {
          currentBalanceMinor: { increment: amountMinor },
          status: "active",
        },
      });

      await tx.giftCardLedger.create({
        data: {
          giftCardId: giftCard.id,
          orderId: input.payment.orderId,
          paymentId: giftCardPayment.id,
          actorUserId: input.actorUserId ?? null,
          entryType: "refund",
          amountMinor,
          balanceAfterMinor,
          note: "Refund credited to gift card.",
          metadata: {
            code: giftCard.code,
            refundId: refund.id,
            sourcePaymentId: input.payment.id,
          },
        },
      });

      refunds.push({
        refundId: refund.id,
        status: "completed",
        eventId: `gift-card:${giftCard.id}`,
      });

      remainingMinor -= amountMinor;
    }
  });

  if (remainingMinor > 0) {
    throw new ConflictError("Gift card refund could not be fully allocated.");
  }

  return refunds;
}
