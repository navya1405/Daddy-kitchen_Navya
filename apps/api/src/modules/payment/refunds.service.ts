import { randomUUID } from "node:crypto";

import type { MarketRuntimeConfig } from "@repo/config";
import { prisma, type Prisma, type Market } from "@repo/db";
import type { PaymentRefundDto, RefundStatus } from "@repo/shared";
import type {
  OrderRefundLineDto,
  OrderRefundPreviewDto,
  OrderRefundSummaryDto,
  RefundMethod,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { logger } from "@/lib/logger.js";
import { notifyRefundStatusChanged } from "@/modules/notifications/notification-events.js";

import { resolvePaymentGateway } from "./gateways/resolve-gateway.js";

type RefundRow = {
  id: string;
  orderId: string;
  paymentId: string;
  status: "pending" | "initiated" | "completed" | "failed";
  amountMinor: number;
  reason: string | null;
  gatewayReference: string | null;
  failureMessage: string | null;
  createdAt: Date;
  processedAt: Date | null;
};

type RefundablePayment = {
  id: string;
  type: string;
  status: string;
  gateway: string;
  amountMinor: number;
  currencyCode: string;
  refunds?: Array<Pick<RefundRow, "status" | "amountMinor">>;
};

type SummaryPayment = Omit<RefundablePayment, "refunds"> & {
  refunds?: RefundRow[];
};

type ProcessRefundRow = Prisma.RefundGetPayload<{
  include: {
    payment: { include: { giftCardEntries: true; refunds: true } };
    order: true;
  };
}>;

type RefundSummaryOrder = {
  id: string;
  publicId: string;
  currencyCode: string;
  payments: SummaryPayment[];
};

type RefundCreateClient = {
  refund: {
    create(args: Prisma.RefundCreateArgs): Promise<unknown>;
  };
};

const NON_FAILED_REFUND_STATUSES = new Set([
  "pending",
  "initiated",
  "completed",
]);
const REFUND_PROCESSING_BATCH_SIZE = 25;
const REFUND_LOCK_TTL_MS = 10 * 60 * 1000;
const REFUND_MAX_ATTEMPTS = 5;
const REFUND_RETRY_BASE_MS = 5 * 60 * 1000;

function toIso(value: Date): string {
  return value.toISOString();
}

function metadataRecord(
  value: Prisma.JsonValue | null,
): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
}

function getGiftCardId(payment: ProcessRefundRow["payment"]): string | null {
  const metadataGiftCardId = metadataRecord(payment.metadata).giftCardId;

  if (typeof metadataGiftCardId === "string") {
    return metadataGiftCardId;
  }

  return payment.giftCardEntries[0]?.giftCardId ?? null;
}

function nextRetryAt(attemptCount: number, now = new Date()): Date {
  const multiplier = 2 ** Math.max(0, attemptCount - 1);
  return new Date(now.getTime() + REFUND_RETRY_BASE_MS * multiplier);
}

function isFinalFailure(error: unknown): boolean {
  return error instanceof ConflictError;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Refund processing failed.";
}

export function refundMethodForPayment(payment: {
  type: string;
  gateway: string;
}): RefundMethod {
  if (payment.type === "gift_card" || payment.gateway === "gift_card") {
    return "gift_card";
  }
  if (["stripe", "razorpay"].includes(payment.gateway)) {
    return "card";
  }
  if (["cod", "pay_at_pickup"].includes(payment.gateway)) {
    return "manual";
  }
  return "unknown";
}

export function nonFailedRefundedMinor(
  refunds: Array<Pick<RefundRow, "status" | "amountMinor">>,
): number {
  return refunds.reduce(
    (total, refund) =>
      total +
      (NON_FAILED_REFUND_STATUSES.has(refund.status) ? refund.amountMinor : 0),
    0,
  );
}

export function refundableMinorForPayment(payment: RefundablePayment): number {
  if (payment.status !== "completed") return 0;

  return Math.max(
    0,
    payment.amountMinor - nonFailedRefundedMinor(payment.refunds ?? []),
  );
}

export function getRefundablePaymentRequests(
  payments: RefundablePayment[],
): Array<{ payment: RefundablePayment; amountMinor: number }> {
  return payments
    .map((payment) => ({
      payment,
      amountMinor: refundableMinorForPayment(payment),
    }))
    .filter((entry) => entry.amountMinor > 0);
}

export async function createOrderRefundRequests(input: {
  tx?: RefundCreateClient;
  orderId: string;
  payments: RefundablePayment[];
  actorUserId?: string | null;
  reason?: string | null;
  source: string;
}): Promise<{ count: number; totalMinor: number }> {
  const client = input.tx ?? prisma;
  const requests = getRefundablePaymentRequests(input.payments);

  for (const request of requests) {
    const refundId = randomUUID();
    await client.refund.create({
      data: {
        id: refundId,
        paymentId: request.payment.id,
        orderId: input.orderId,
        createdByUserId: input.actorUserId ?? null,
        status: "pending",
        amountMinor: request.amountMinor,
        reason: input.reason ?? null,
        idempotencyKey: `refund:${refundId}`,
        metadata: { source: input.source },
      },
    });
  }

  return {
    count: requests.length,
    totalMinor: requests.reduce((total, request) => total + request.amountMinor, 0),
  };
}

async function acquireRefundLock(input: {
  refundId: string;
  lockToken: string;
  now?: Date;
}): Promise<boolean> {
  const now = input.now ?? new Date();
  const staleLockBefore = new Date(now.getTime() - REFUND_LOCK_TTL_MS);
  const result = await prisma.refund.updateMany({
    where: {
      id: input.refundId,
      status: "pending",
      AND: [
        { OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }] },
        { OR: [{ lockedAt: null }, { lockedAt: { lt: staleLockBefore } }] },
      ],
    },
    data: {
      lockedAt: now,
      lockToken: input.lockToken,
    },
  });

  return result.count === 1;
}

async function releaseRefundLock(input: {
  refundId: string;
  lockToken: string;
}): Promise<void> {
  await prisma.refund.updateMany({
    where: { id: input.refundId, lockToken: input.lockToken },
    data: { lockedAt: null, lockToken: null },
  });
}

async function syncPaymentRefundStatus(paymentId: string): Promise<void> {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { refunds: true },
  });

  if (!payment || payment.status !== "completed") {
    return;
  }

  const completedMinor = payment.refunds.reduce(
    (total, refund) =>
      total + (refund.status === "completed" ? refund.amountMinor : 0),
    0,
  );

  if (completedMinor < payment.amountMinor) {
    return;
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: "refunded", refundedAt: new Date() },
  });
}

async function completeRefund(input: {
  refund: ProcessRefundRow;
  status: Extract<RefundStatus, "initiated" | "completed">;
  gatewayReference: string;
  lockToken: string;
}): Promise<PaymentRefundDto> {
  const processedAt = input.status === "completed" ? new Date() : null;
  await prisma.refund.update({
    where: { id: input.refund.id },
    data: {
      status: input.status,
      gatewayReference: input.gatewayReference,
      processedAt,
      failureCode: null,
      failureMessage: null,
      lastAttemptAt: new Date(),
      nextAttemptAt: null,
      attemptCount: { increment: 1 },
      lockedAt: null,
      lockToken: null,
    },
  });

  if (input.status === "completed") {
    await syncPaymentRefundStatus(input.refund.paymentId);
  }

  void notifyRefundStatusChanged({
    market: input.refund.order.market,
    refundId: input.refund.id,
    status: input.status,
    eventId: input.gatewayReference,
  });

  return { providerRef: input.gatewayReference, status: input.status };
}

async function processCardRefund(input: {
  refund: ProcessRefundRow;
  market: MarketRuntimeConfig;
  lockToken: string;
}): Promise<PaymentRefundDto> {
  if (!input.refund.payment.gatewayReference) {
    throw new ConflictError("Payment is missing a gateway reference.");
  }

  const gateway = resolvePaymentGateway(input.market);
  const result = await gateway.refund({
    paymentId: input.refund.paymentId,
    providerRef: input.refund.payment.gatewayReference,
    amountMinor: input.refund.amountMinor,
    currencyCode: input.refund.payment.currencyCode,
    reason: input.refund.reason ?? undefined,
    idempotencyKey: input.refund.idempotencyKey ?? `refund:${input.refund.id}`,
    metadata: {
      refundId: input.refund.id,
      orderId: input.refund.orderId,
      paymentId: input.refund.paymentId,
    },
  });

  const status = result.status === "completed" ? "completed" : "initiated";
  return completeRefund({
    refund: input.refund,
    status,
    gatewayReference: result.providerRef,
    lockToken: input.lockToken,
  });
}

async function processGiftCardRefund(input: {
  refund: ProcessRefundRow;
  lockToken: string;
}): Promise<PaymentRefundDto> {
  const giftCardId = getGiftCardId(input.refund.payment);

  if (!giftCardId) {
    throw new ConflictError("Gift card payment is missing refund metadata.");
  }

  const gatewayReference = await prisma.$transaction(async (tx) => {
    const giftCard = await tx.giftCard.findFirst({
      where: { id: giftCardId },
      select: { id: true, code: true, currentBalanceMinor: true },
    });

    if (!giftCard) {
      throw new ConflictError("Gift card for refund was not found.");
    }

    const balanceAfterMinor =
      giftCard.currentBalanceMinor + input.refund.amountMinor;
    const gatewayReference = `gift-card:${giftCard.id}`;

    await tx.giftCard.update({
      where: { id: giftCard.id },
      data: {
        currentBalanceMinor: { increment: input.refund.amountMinor },
        status: "active",
      },
    });

    await tx.giftCardLedger.create({
      data: {
        giftCardId: giftCard.id,
        orderId: input.refund.orderId,
        paymentId: input.refund.paymentId,
        actorUserId: input.refund.createdByUserId,
        entryType: "refund",
        amountMinor: input.refund.amountMinor,
        balanceAfterMinor,
        note: "Refund credited to gift card.",
        metadata: {
          code: giftCard.code,
          refundId: input.refund.id,
          source: "refund_processor",
        },
      },
    });

    await tx.refund.update({
      where: { id: input.refund.id },
      data: {
        status: "completed",
        gatewayReference,
        processedAt: new Date(),
        failureCode: null,
        failureMessage: null,
        lastAttemptAt: new Date(),
        nextAttemptAt: null,
        attemptCount: { increment: 1 },
        lockedAt: null,
        lockToken: null,
      },
    });

    return gatewayReference;
  });

  await syncPaymentRefundStatus(input.refund.paymentId);
  void notifyRefundStatusChanged({
    market: input.refund.order.market,
    refundId: input.refund.id,
    status: "completed",
    eventId: gatewayReference,
  });

  return { providerRef: gatewayReference, status: "completed" };
}

async function markRefundAttemptFailed(input: {
  refund: ProcessRefundRow;
  lockToken: string;
  error: unknown;
}): Promise<"failed" | "retry_scheduled"> {
  const now = new Date();
  const nextAttemptCount = input.refund.attemptCount + 1;
  const finalFailure =
    isFinalFailure(input.error) || nextAttemptCount >= REFUND_MAX_ATTEMPTS;
  const status = finalFailure ? "failed" : "pending";
  const nextAttemptAt = finalFailure ? null : nextRetryAt(nextAttemptCount, now);
  const message = errorMessage(input.error);

  await prisma.refund.updateMany({
    where: { id: input.refund.id, lockToken: input.lockToken },
    data: {
      status,
      failureCode:
        input.error instanceof Error ? input.error.name : "REFUND_PROCESSING_ERROR",
      failureMessage: message,
      attemptCount: { increment: 1 },
      lastAttemptAt: now,
      nextAttemptAt,
      lockedAt: null,
      lockToken: null,
    },
  });

  if (finalFailure) {
    void notifyRefundStatusChanged({
      market: input.refund.order.market,
      refundId: input.refund.id,
      status: "failed",
      eventId: input.refund.gatewayReference ?? input.refund.id,
    });
  }

  return finalFailure ? "failed" : "retry_scheduled";
}

export type RefundProcessingResult = {
  checked: number;
  completed: number;
  initiated: number;
  failed: number;
  retryScheduled: number;
  skipped: number;
  errors: number;
};

export async function processRefundById(input: {
  market: MarketRuntimeConfig;
  refundId: string;
}): Promise<PaymentRefundDto | null> {
  const lockToken = randomUUID();
  const locked = await acquireRefundLock({ refundId: input.refundId, lockToken });

  if (!locked) {
    return null;
  }

  const refund = await prisma.refund.findFirst({
    where: {
      id: input.refundId,
      lockToken,
      order: { market: input.market.market as Market },
    },
    include: {
      payment: { include: { giftCardEntries: true, refunds: true } },
      order: true,
    },
  });

  if (!refund) {
    await releaseRefundLock({ refundId: input.refundId, lockToken });
    return null;
  }

  try {
    logger.info(
      { event: "refund.processor_started", refundId: refund.id },
      "refund.processor_started",
    );

    const method = refundMethodForPayment(refund.payment);
    const result =
      method === "gift_card"
        ? await processGiftCardRefund({ refund, lockToken })
        : method === "card"
          ? await processCardRefund({ refund, market: input.market, lockToken })
          : await Promise.reject(
              new ConflictError("Refund method requires manual handling."),
            );

    logger.info(
      {
        event: "refund.processor_completed",
        refundId: refund.id,
        status: result.status,
      },
      "refund.processor_completed",
    );

    return result;
  } catch (error) {
    const outcome = await markRefundAttemptFailed({ refund, lockToken, error });
    logger.warn(
      {
        event:
          outcome === "failed"
            ? "refund.processor_failed"
            : "refund.processor_retry_scheduled",
        refundId: refund.id,
        err: error,
      },
      outcome === "failed"
        ? "refund.processor_failed"
        : "refund.processor_retry_scheduled",
    );
    return null;
  }
}

export async function processPendingRefunds(input: {
  market: MarketRuntimeConfig;
}): Promise<RefundProcessingResult> {
  const now = new Date();
  const refunds = await prisma.refund.findMany({
    where: {
      status: "pending",
      OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }],
      order: { market: input.market.market as Market },
    },
    select: { id: true },
    orderBy: { createdAt: "asc" },
    take: REFUND_PROCESSING_BATCH_SIZE,
  });
  const result: RefundProcessingResult = {
    checked: 0,
    completed: 0,
    initiated: 0,
    failed: 0,
    retryScheduled: 0,
    skipped: 0,
    errors: 0,
  };

  for (const refund of refunds) {
    const before = await prisma.refund.findUnique({
      where: { id: refund.id },
      select: { attemptCount: true },
    });
    result.checked += 1;

    try {
      const processed = await processRefundById({
        market: input.market,
        refundId: refund.id,
      });

      if (!processed) {
        const after = await prisma.refund.findUnique({
          where: { id: refund.id },
          select: { status: true, nextAttemptAt: true, attemptCount: true },
        });

        if (!after || after.attemptCount === before?.attemptCount) {
          result.skipped += 1;
        } else if (after.status === "failed") {
          result.failed += 1;
        } else if (after.nextAttemptAt) {
          result.retryScheduled += 1;
        } else {
          result.errors += 1;
        }
        continue;
      }

      if (processed.status === "completed") {
        result.completed += 1;
      } else if (processed.status === "initiated") {
        result.initiated += 1;
      }
    } catch (error) {
      result.errors += 1;
      logger.warn(
        { event: "refund.processor_error", refundId: refund.id, err: error },
        "refund.processor_error",
      );
    }
  }

  return result;
}

function toRefundLine(input: {
  order: Pick<RefundSummaryOrder, "publicId" | "currencyCode">;
  payment: SummaryPayment;
  refund: RefundRow;
}): OrderRefundLineDto {
  return {
    id: input.refund.id,
    orderId: input.refund.orderId,
    orderPublicId: input.order.publicId,
    paymentId: input.refund.paymentId,
    method: refundMethodForPayment(input.payment),
    gateway: input.payment.gateway,
    status: input.refund.status,
    amountMinor: input.refund.amountMinor,
    currencyCode: input.payment.currencyCode || input.order.currencyCode,
    reason: input.refund.reason,
    gatewayReference: input.refund.gatewayReference,
    failureMessage: input.refund.failureMessage,
    createdAt: toIso(input.refund.createdAt),
    processedAt: input.refund.processedAt
      ? toIso(input.refund.processedAt)
      : null,
  };
}

export function toOrderRefundSummary(
  order: RefundSummaryOrder,
): OrderRefundSummaryDto {
  const lines = order.payments.flatMap((payment) =>
    (payment.refunds ?? []).map((refund) =>
      toRefundLine({ order, payment, refund }),
    ),
  );

  return {
    totalRefundableMinor: order.payments.reduce(
      (total, payment) => total + refundableMinorForPayment(payment),
      0,
    ),
    totalRefundedMinor: lines.reduce(
      (total, line) =>
        total + (line.status === "completed" ? line.amountMinor : 0),
      0,
    ),
    totalPendingMinor: lines.reduce(
      (total, line) =>
        total +
        (["pending", "initiated"].includes(line.status) ? line.amountMinor : 0),
      0,
    ),
    totalFailedMinor: lines.reduce(
      (total, line) => total + (line.status === "failed" ? line.amountMinor : 0),
      0,
    ),
    lines,
  };
}

export async function getOrderRefundPreview(input: {
  market: Market;
  orderId: string;
  outletId?: string;
}): Promise<OrderRefundPreviewDto> {
  const order = await prisma.order.findFirst({
    where: {
      id: input.orderId,
      market: input.market,
      ...(input.outletId ? { outletId: input.outletId } : {}),
    },
    include: {
      payments: {
        include: { refunds: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  const lines = order.payments
    .filter((payment) => payment.status === "completed")
    .map((payment) => {
      const alreadyRefundedMinor = nonFailedRefundedMinor(payment.refunds);
      return {
        paymentId: payment.id,
        method: refundMethodForPayment(payment),
        gateway: payment.gateway,
        paidMinor: payment.amountMinor,
        alreadyRefundedMinor,
        refundableMinor: refundableMinorForPayment(payment),
        currencyCode: payment.currencyCode,
      };
    });
  const alreadyRefundedMinor = lines.reduce(
    (total, line) => total + line.alreadyRefundedMinor,
    0,
  );
  const refundableMinor = lines.reduce(
    (total, line) => total + line.refundableMinor,
    0,
  );

  return {
    orderId: order.id,
    orderPublicId: order.publicId,
    currencyCode: order.currencyCode,
    paidMinor: order.paidMinor,
    alreadyRefundedMinor,
    refundableMinor,
    nonRefundableMinor: Math.max(
      0,
      order.paidMinor - alreadyRefundedMinor - refundableMinor,
    ),
    lines,
  };
}
