import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MarketRuntimeConfig } from "@repo/config";

const dbMocks = vi.hoisted(() => ({
  refundCreate: vi.fn(),
  refundUpdate: vi.fn(),
  refundUpdateMany: vi.fn(),
  refundFindFirst: vi.fn(),
  refundFindMany: vi.fn(),
  refundFindUnique: vi.fn(),
  paymentFindUnique: vi.fn(),
  paymentUpdate: vi.fn(),
  orderFindFirst: vi.fn(),
  giftCardFindFirst: vi.fn(),
  giftCardUpdate: vi.fn(),
  giftCardLedgerCreate: vi.fn(),
  orderStatusLogCreate: vi.fn(),
  transaction: vi.fn(),
  gatewayRefund: vi.fn(),
  gatewayVerifyWebhook: vi.fn(),
  notifyRefundStatusChanged: vi.fn(),
}));

const mockPrisma = vi.hoisted(() => ({
  refund: {
    create: dbMocks.refundCreate,
    update: dbMocks.refundUpdate,
    updateMany: dbMocks.refundUpdateMany,
    findFirst: dbMocks.refundFindFirst,
    findMany: dbMocks.refundFindMany,
    findUnique: dbMocks.refundFindUnique,
  },
  payment: {
    findUnique: dbMocks.paymentFindUnique,
    update: dbMocks.paymentUpdate,
  },
  order: { findFirst: dbMocks.orderFindFirst },
  giftCard: {
    findFirst: dbMocks.giftCardFindFirst,
    update: dbMocks.giftCardUpdate,
  },
  giftCardLedger: { create: dbMocks.giftCardLedgerCreate },
  orderStatusLog: { create: dbMocks.orderStatusLogCreate },
  $transaction: dbMocks.transaction,
}));

vi.mock("@repo/db", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/modules/payment/gateways/resolve-gateway.js", () => ({
  resolvePaymentGateway: () => ({
    provider: "stripe",
    refund: dbMocks.gatewayRefund,
    verifyWebhook: dbMocks.gatewayVerifyWebhook,
    createIntent: vi.fn(),
  }),
}));

vi.mock("@/modules/notifications/notification-events.js", () => ({
  notifyPaymentFailed: vi.fn(),
  notifyPaymentSucceeded: vi.fn(),
  notifyRefundCreated: vi.fn(),
  notifyRefundStatusChanged: dbMocks.notifyRefundStatusChanged,
}));

vi.mock("@/lib/logger.js", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

function payment(overrides: Record<string, unknown> = {}) {
  return {
    id: "payment-card",
    type: "full",
    status: "completed",
    gateway: "stripe",
    amountMinor: 1500,
    currencyCode: "GBP",
    refunds: [],
    ...overrides,
  };
}

function refundRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    paymentId: "payment-card",
    orderId: "order-1",
    createdByUserId: null,
    status: "pending",
    amountMinor: 1500,
    reason: "Cancelled",
    gatewayReference: null,
    failureCode: null,
    failureMessage: null,
    attemptCount: 0,
    lastAttemptAt: null,
    nextAttemptAt: null,
    idempotencyKey: "refund:00000000-0000-0000-0000-000000000001",
    lockedAt: new Date(),
    lockToken: "lock-token",
    metadata: { source: "admin_orders" },
    processedAt: null,
    createdAt: new Date("2026-06-25T10:00:00.000Z"),
    updatedAt: new Date("2026-06-25T10:00:00.000Z"),
    payment: {
      ...payment(),
      id: "payment-card",
      gatewayReference: "pi_123",
      giftCardEntries: [],
      refunds: [],
    },
    order: { id: "order-1", market: "UK" },
    ...overrides,
  };
}

const market = {
  market: "UK",
  stage: "test",
  appBaseUrl: "http://localhost:3000",
  apiBaseUrl: "http://localhost:4000",
  currencyCode: "GBP",
  currencySymbol: "GBP",
  paymentProvider: "stripe",
} as unknown as MarketRuntimeConfig;

describe("refunds service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.refundUpdateMany.mockResolvedValue({ count: 1 });
    dbMocks.refundUpdate.mockResolvedValue({});
    dbMocks.paymentUpdate.mockResolvedValue({});
    dbMocks.paymentFindUnique.mockResolvedValue(null);
    dbMocks.transaction.mockImplementation(async (callback) =>
      callback({
        refund: mockPrisma.refund,
        payment: mockPrisma.payment,
        giftCard: mockPrisma.giftCard,
        giftCardLedger: mockPrisma.giftCardLedger,
        orderStatusLog: mockPrisma.orderStatusLog,
      }),
    );
  });

  it("calculates remaining refundable balances excluding failed refunds", async () => {
    const { getRefundablePaymentRequests } = await import(
      "@/modules/payment/refunds.service.js"
    );

    const requests = getRefundablePaymentRequests([
      payment({
        amountMinor: 2000,
        refunds: [
          { status: "completed", amountMinor: 500 },
          { status: "pending", amountMinor: 250 },
          { status: "initiated", amountMinor: 100 },
          { status: "failed", amountMinor: 999 },
        ],
      }),
      payment({ id: "payment-pending", status: "pending", amountMinor: 3000 }),
    ]);

    expect(requests).toEqual([
      expect.objectContaining({
        payment: expect.objectContaining({ id: "payment-card" }),
        amountMinor: 1150,
      }),
    ]);
  });

  it("creates one refund request per original completed payment method", async () => {
    const { createOrderRefundRequests } = await import(
      "@/modules/payment/refunds.service.js"
    );

    const result = await createOrderRefundRequests({
      tx: mockPrisma,
      orderId: "order-1",
      actorUserId: "user-1",
      reason: "Cancelled",
      source: "admin_orders",
      payments: [
        payment({ id: "payment-gift", type: "gift_card", gateway: "gift_card", amountMinor: 8500 }),
        payment({ id: "payment-card", type: "full", gateway: "stripe", amountMinor: 1500 }),
        payment({ id: "payment-failed", status: "failed", amountMinor: 400 }),
      ],
    });

    expect(result).toEqual({ count: 2, totalMinor: 10000 });
    expect(dbMocks.refundCreate).toHaveBeenCalledTimes(2);
    expect(dbMocks.refundCreate).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        data: expect.objectContaining({
          paymentId: "payment-gift",
          orderId: "order-1",
          createdByUserId: "user-1",
          status: "pending",
          amountMinor: 8500,
          reason: "Cancelled",
          idempotencyKey: expect.stringMatching(/^refund:/),
          metadata: { source: "admin_orders" },
        }),
      }),
    );
    expect(dbMocks.refundCreate).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        data: expect.objectContaining({
          paymentId: "payment-card",
          amountMinor: 1500,
        }),
      }),
    );
  });

  it("maps refund summaries with method splits and totals", async () => {
    const { toOrderRefundSummary } = await import(
      "@/modules/payment/refunds.service.js"
    );
    const createdAt = new Date("2026-06-25T10:00:00.000Z");

    const summary = toOrderRefundSummary({
      id: "order-1",
      publicId: "DK-1",
      currencyCode: "GBP",
      payments: [
        payment({
          id: "payment-card",
          amountMinor: 1500,
          refunds: [
            {
              id: "refund-1",
              orderId: "order-1",
              paymentId: "payment-card",
              status: "completed",
              amountMinor: 500,
              reason: "Cancelled",
              gatewayReference: "re_1",
              failureMessage: null,
              createdAt,
              processedAt: createdAt,
            },
          ],
        }),
        payment({
          id: "payment-gift",
          type: "gift_card",
          gateway: "gift_card",
          amountMinor: 8500,
          refunds: [
            {
              id: "refund-2",
              orderId: "order-1",
              paymentId: "payment-gift",
              status: "pending",
              amountMinor: 8500,
              reason: null,
              gatewayReference: null,
              failureMessage: null,
              createdAt,
              processedAt: null,
            },
          ],
        }),
      ],
    });

    expect(summary).toEqual(
      expect.objectContaining({
        totalRefundableMinor: 1000,
        totalRefundedMinor: 500,
        totalPendingMinor: 8500,
        totalFailedMinor: 0,
      }),
    );
    expect(summary.lines).toEqual([
      expect.objectContaining({ method: "card", amountMinor: 500 }),
      expect.objectContaining({ method: "gift_card", amountMinor: 8500 }),
    ]);
  });

  it("processes a pending card refund through the gateway with idempotency", async () => {
    const { processRefundById } = await import(
      "@/modules/payment/refunds.service.js"
    );
    dbMocks.refundFindFirst.mockResolvedValue(refundRow());
    dbMocks.gatewayRefund.mockResolvedValue({ providerRef: "re_123", status: "completed" });
    dbMocks.paymentFindUnique.mockResolvedValue({
      id: "payment-card",
      status: "completed",
      amountMinor: 1500,
      refunds: [{ status: "completed", amountMinor: 1500 }],
    });

    const result = await processRefundById({ market, refundId: "00000000-0000-0000-0000-000000000001" });

    expect(result).toEqual({ providerRef: "re_123", status: "completed" });
    expect(dbMocks.gatewayRefund).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentId: "payment-card",
        providerRef: "pi_123",
        amountMinor: 1500,
        idempotencyKey: "refund:00000000-0000-0000-0000-000000000001",
        metadata: expect.objectContaining({ refundId: "00000000-0000-0000-0000-000000000001" }),
      }),
    );
    expect(dbMocks.refundUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "00000000-0000-0000-0000-000000000001" },
        data: expect.objectContaining({
          status: "completed",
          gatewayReference: "re_123",
          attemptCount: { increment: 1 },
          lockedAt: null,
          lockToken: null,
        }),
      }),
    );
    expect(dbMocks.paymentUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "payment-card" },
        data: expect.objectContaining({ status: "refunded" }),
      }),
    );
  });

  it("credits gift-card refunds through the gift-card ledger", async () => {
    const { processRefundById } = await import(
      "@/modules/payment/refunds.service.js"
    );
    dbMocks.refundFindFirst.mockResolvedValue(
      refundRow({
        paymentId: "payment-gift",
        amountMinor: 8500,
        payment: {
          ...payment({ id: "payment-gift", type: "gift_card", gateway: "gift_card", amountMinor: 8500 }),
          gatewayReference: null,
          metadata: { giftCardId: "gift-1" },
          giftCardEntries: [],
          refunds: [],
        },
      }),
    );
    dbMocks.giftCardFindFirst.mockResolvedValue({
      id: "gift-1",
      code: "GC-1",
      currentBalanceMinor: 100,
    });

    const result = await processRefundById({ market, refundId: "00000000-0000-0000-0000-000000000001" });

    expect(result).toEqual({ providerRef: "gift-card:gift-1", status: "completed" });
    expect(dbMocks.giftCardUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "gift-1" },
        data: expect.objectContaining({ currentBalanceMinor: { increment: 8500 } }),
      }),
    );
    expect(dbMocks.giftCardLedgerCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          giftCardId: "gift-1",
          paymentId: "payment-gift",
          entryType: "refund",
          amountMinor: 8500,
          balanceAfterMinor: 8600,
        }),
      }),
    );
  });

  it("schedules retryable gateway failures with backoff", async () => {
    const { processRefundById } = await import(
      "@/modules/payment/refunds.service.js"
    );
    dbMocks.refundFindFirst.mockResolvedValue(refundRow({ attemptCount: 1 }));
    dbMocks.gatewayRefund.mockRejectedValue(new Error("Stripe timeout"));

    const result = await processRefundById({ market, refundId: "00000000-0000-0000-0000-000000000001" });

    expect(result).toBeNull();
    expect(dbMocks.refundUpdateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { id: "00000000-0000-0000-0000-000000000001", lockToken: expect.any(String) },
        data: expect.objectContaining({
          status: "pending",
          failureMessage: "Stripe timeout",
          attemptCount: { increment: 1 },
          nextAttemptAt: expect.any(Date),
          lockedAt: null,
          lockToken: null,
        }),
      }),
    );
  });

  it("marks max-attempt gateway failures as failed", async () => {
    const { processRefundById } = await import(
      "@/modules/payment/refunds.service.js"
    );
    dbMocks.refundFindFirst.mockResolvedValue(refundRow({ attemptCount: 4 }));
    dbMocks.gatewayRefund.mockRejectedValue(new Error("Stripe refused refund"));

    await processRefundById({ market, refundId: "00000000-0000-0000-0000-000000000001" });

    expect(dbMocks.refundUpdateMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "failed",
          failureMessage: "Stripe refused refund",
          nextAttemptAt: null,
        }),
      }),
    );
    expect(dbMocks.notifyRefundStatusChanged).toHaveBeenCalledWith(
      expect.objectContaining({ status: "failed" }),
    );
  });

  it("skips processing when the refund lock is already held", async () => {
    const { processRefundById } = await import(
      "@/modules/payment/refunds.service.js"
    );
    dbMocks.refundUpdateMany.mockResolvedValueOnce({ count: 0 });

    const result = await processRefundById({ market, refundId: "00000000-0000-0000-0000-000000000001" });

    expect(result).toBeNull();
    expect(dbMocks.refundFindFirst).not.toHaveBeenCalled();
    expect(dbMocks.gatewayRefund).not.toHaveBeenCalled();
  });

  it("updates the matching refund row from Stripe refund webhooks", async () => {
    const { handlePaymentWebhook } = await import(
      "@/modules/payment/payment.service.js"
    );
    dbMocks.gatewayVerifyWebhook.mockReturnValue({
      id: "evt_refund",
      provider: "stripe",
      kind: "refunded",
      paymentId: "payment-card",
      refundId: "00000000-0000-0000-0000-000000000001",
      providerRef: "pi_123",
      paymentProviderRef: "pi_123",
      refundProviderRef: "re_123",
      refundStatus: "completed",
      amountMinor: 1500,
      currencyCode: "GBP",
    });
    dbMocks.paymentFindUnique.mockResolvedValue({
      id: "payment-card",
      orderId: "order-1",
      status: "completed",
      externalReference: null,
      refundedAt: null,
      amountMinor: 1500,
      order: { id: "order-1", market: "UK", status: "cancelled" },
    });
    dbMocks.refundFindFirst.mockResolvedValue({
      id: "00000000-0000-0000-0000-000000000001",
    });

    await handlePaymentWebhook({
      market,
      provider: "stripe",
      rawBody: Buffer.from("{}"),
      signature: "sig",
    });

    expect(dbMocks.refundUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          paymentId: "payment-card",
          OR: [
            { id: "00000000-0000-0000-0000-000000000001" },
            { gatewayReference: "re_123" },
          ],
        },
        data: expect.objectContaining({
          status: "completed",
          gatewayReference: "re_123",
          processedAt: expect.any(Date),
        }),
      }),
    );
  });
});
