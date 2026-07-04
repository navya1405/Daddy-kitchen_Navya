import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

process.env.STRIPE_SECRET_KEY ??= "sk_test_payment";
process.env.STRIPE_WEBHOOK_SECRET ??= "whsec_payment";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
  readAuthorizationContextForUser: vi.fn(),
}));

const stripeMocks = vi.hoisted(() => ({
  paymentIntentCreate: vi.fn(),
  paymentIntentRetrieve: vi.fn(),
  refundCreate: vi.fn(),
  constructEvent: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  orderFindFirst: vi.fn(),
  orderUpdate: vi.fn(),
  paymentFindFirst: vi.fn(),
  paymentFindMany: vi.fn(),
  paymentFindUnique: vi.fn(),
  paymentCreate: vi.fn(),
  paymentUpdate: vi.fn(),
  onlineOrderPaymentIntentFindFirst: vi.fn(),
  onlineOrderPaymentIntentFindMany: vi.fn(),
  onlineOrderPaymentIntentFindUnique: vi.fn(),
  onlineOrderPaymentIntentCreate: vi.fn(),
  onlineOrderPaymentIntentUpdate: vi.fn(),
  refundCreate: vi.fn(),
  refundUpdate: vi.fn(),
  orderStatusLogCreate: vi.fn(),
  giftCardFindFirst: vi.fn(),
  giftCardUpdate: vi.fn(),
  giftCardLedgerCreate: vi.fn(),
  transaction: vi.fn(async (callback: (tx: unknown) => unknown) =>
    callback(mockPrisma),
  ),
}));

const mockPrisma = vi.hoisted(() => ({
  order: {
    findFirst: dbMocks.orderFindFirst,
    update: dbMocks.orderUpdate,
  },
  payment: {
    findFirst: dbMocks.paymentFindFirst,
    findMany: dbMocks.paymentFindMany,
    findUnique: dbMocks.paymentFindUnique,
    create: dbMocks.paymentCreate,
    update: dbMocks.paymentUpdate,
  },
  onlineOrderPaymentIntent: {
    findFirst: dbMocks.onlineOrderPaymentIntentFindFirst,
    findMany: dbMocks.onlineOrderPaymentIntentFindMany,
    findUnique: dbMocks.onlineOrderPaymentIntentFindUnique,
    create: dbMocks.onlineOrderPaymentIntentCreate,
    update: dbMocks.onlineOrderPaymentIntentUpdate,
  },
  refund: {
    create: dbMocks.refundCreate,
    update: dbMocks.refundUpdate,
  },
  orderStatusLog: {
    create: dbMocks.orderStatusLogCreate,
  },
  giftCard: {
    findFirst: dbMocks.giftCardFindFirst,
    update: dbMocks.giftCardUpdate,
  },
  giftCardLedger: {
    create: dbMocks.giftCardLedgerCreate,
  },
  $transaction: dbMocks.transaction,
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
  readAuthorizationContextForUser: authorizationMocks.readAuthorizationContextForUser,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_context: unknown, callback: () => unknown) =>
    callback(),
  runWithPrismaUser: (
    _userId: string | null | undefined,
    callback: () => unknown,
  ) => callback(),
  prisma: mockPrisma,
  Prisma: {
    DbNull: Symbol("DbNull"),
    QueryMode: { insensitive: "insensitive" },
  },
}));

vi.mock("stripe", () => ({
  default: vi.fn(function Stripe() {
    return {
      paymentIntents: {
        create: stripeMocks.paymentIntentCreate,
        retrieve: stripeMocks.paymentIntentRetrieve,
      },
      refunds: { create: stripeMocks.refundCreate },
      webhooks: { constructEvent: stripeMocks.constructEvent },
    };
  }),
}));

const orderId = "99999999-9999-4999-8999-999999999999";
const orderPublicId = "DK-ORDER-1";
const paymentId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const giftCardPaymentId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const giftCardId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

function pendingOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: orderId,
    publicId: orderPublicId,
    market: "UK",
    paidMinor: 0,
    balanceDueMinor: 2000,
    status: "placed",
    payments: [],
    ...overrides,
  };
}

function completedGatewayPayment(overrides: Record<string, unknown> = {}) {
  return {
    id: paymentId,
    orderId,
    type: "full",
    status: "completed",
    gateway: "stripe",
    amountMinor: 2000,
    currencyCode: "GBP",
    gatewayReference: "pi_test_1",
    externalReference: null,
    metadata: null,
    refunds: [],
    order: pendingOrder({
      market: "UK",
      payments: [],
    }),
    ...overrides,
  };
}

const menuItemId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

function onlineOrderRequest(overrides: Record<string, unknown> = {}) {
  return {
    outletCode: "VIZAG-01",
    orderTiming: "instant",
    fulfillmentType: "delivery",
    customer: {
      name: "Guest Customer",
      phone: "+919999999999",
      email: "guest@example.com",
    },
    deliveryAddress: {
      line1: "10 Beach Road",
      city: "Visakhapatnam",
      postalCode: "530001",
      instructions: "Ring the bell",
    },
    latitude: 17.6869,
    longitude: 83.2186,
    items: [{ menuItemId, quantity: 2 }],
    paymentMethod: "online",
    ...overrides,
  };
}

function failedOnlineIntent(overrides: Record<string, unknown> = {}) {
  return {
    id: paymentId,
    userId: null,
    orderId: null,
    market: "UK",
    status: "failed",
    gateway: "stripe",
    amountMinor: 2000,
    currencyCode: "GBP",
    gatewayReference: "pi_test_1",
    clientSecret: "pi_secret_1",
    failureCode: "card_declined",
    failureMessage: "The card was declined.",
    requestJson: onlineOrderRequest(),
    idempotencyKey: "idem-online-1",
    ...overrides,
  };
}

async function appRequest() {
  const { createApp } = await import("@/app.js");
  return request(createApp());
}

describe("payment integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);
    authorizationMocks.readAuthorizationContextForUser.mockResolvedValue(null);
    stripeMocks.paymentIntentCreate.mockResolvedValue({
      id: "pi_test_1",
      client_secret: "pi_secret_1",
    });
    stripeMocks.refundCreate.mockResolvedValue({
      id: "re_test_1",
      status: "succeeded",
    });
    dbMocks.refundCreate.mockResolvedValue({ id: "refund-1" });
    dbMocks.onlineOrderPaymentIntentFindFirst.mockResolvedValue(null);
    dbMocks.onlineOrderPaymentIntentFindMany.mockResolvedValue([]);
    dbMocks.onlineOrderPaymentIntentFindUnique.mockResolvedValue(null);
    dbMocks.onlineOrderPaymentIntentCreate.mockResolvedValue({});
    dbMocks.onlineOrderPaymentIntentUpdate.mockResolvedValue({});
    dbMocks.transaction.mockImplementation(async (callback) =>
      callback(mockPrisma),
    );
  });

  it("reconciles stale pending Stripe payments that succeeded", async () => {
    const { reconcilePendingPayments } =
      await import("@/modules/payment/payment.service.js");
    const createdAt = new Date(Date.now() - 10 * 60 * 1000);

    dbMocks.paymentFindMany.mockResolvedValue([
      {
        id: paymentId,
        gatewayReference: "pi_test_1",
        createdAt,
      },
    ]);
    stripeMocks.paymentIntentRetrieve.mockResolvedValue({
      id: "pi_test_1",
      status: "succeeded",
      amount_received: 1000,
      currency: "gbp",
      metadata: { paymentId, orderId, market: "UK" },
      latest_charge: null,
      payment_method_types: ["card"],
    });
    dbMocks.paymentFindUnique.mockResolvedValue({
      id: paymentId,
      orderId,
      status: "pending",
      amountMinor: 1000,
      externalReference: null,
      metadata: null,
      order: pendingOrder({ paidMinor: 0, balanceDueMinor: 1000 }),
    });

    const result = await reconcilePendingPayments({
      market: {
        market: "UK",
        currency: "GBP",
        taxMode: "VAT",
        paymentProvider: "stripe",
        addressCodeMode: "postcode",
        locale: "en-GB",
        timezone: "Europe/London",
        publicDomain: "uk.example.test",
        publicUrl: "https://uk.example.test",
      },
    });

    expect(result).toEqual({
      checked: 1,
      completed: 1,
      failed: 0,
      skipped: 0,
      errors: 0,
    });
    expect(stripeMocks.paymentIntentRetrieve).toHaveBeenCalledWith(
      "pi_test_1",
      { expand: ["latest_charge"] },
    );
    expect(dbMocks.paymentUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: paymentId },
        data: expect.objectContaining({ status: "completed" }),
      }),
    );
    expect(dbMocks.orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: orderId },
        data: expect.objectContaining({ paidMinor: 1000, balanceDueMinor: 0 }),
      }),
    );
  });

  it("settles an existing order-bound payment when Stripe reconciliation succeeds", async () => {
    const { reconcilePendingPayments } =
      await import("@/modules/payment/payment.service.js");

    dbMocks.paymentFindMany.mockResolvedValue([
      {
        id: paymentId,
        gatewayReference: "pi_test_1",
        createdAt: new Date(Date.now() - 10 * 60 * 1000),
      },
    ]);
    stripeMocks.paymentIntentRetrieve.mockResolvedValue({
      id: "pi_test_1",
      status: "succeeded",
      amount_received: 1000,
      currency: "gbp",
      metadata: { paymentId, orderId, market: "UK" },
      latest_charge: null,
      payment_method_types: ["card"],
    });
    dbMocks.paymentFindUnique.mockResolvedValue({
      id: paymentId,
      orderId,
      status: "pending",
      amountMinor: 1000,
      externalReference: null,
      metadata: null,
      order: pendingOrder({
        status: "placed",
        paidMinor: 0,
        balanceDueMinor: 1000,
      }),
    });

    await reconcilePendingPayments({
      market: {
        market: "UK",
        currency: "GBP",
        taxMode: "VAT",
        paymentProvider: "stripe",
        addressCodeMode: "postcode",
        locale: "en-GB",
        timezone: "Europe/London",
        publicDomain: "uk.example.test",
        publicUrl: "https://uk.example.test",
      },
    });

    expect(dbMocks.orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: orderId },
        data: expect.objectContaining({
          paidMinor: 1000,
          balanceDueMinor: 0,
        }),
      }),
    );
  });

  it("leaves still-processing Stripe payments pending during reconciliation", async () => {
    const { reconcilePendingPayments } =
      await import("@/modules/payment/payment.service.js");

    dbMocks.paymentFindMany.mockResolvedValue([
      {
        id: paymentId,
        gatewayReference: "pi_test_1",
        createdAt: new Date(Date.now() - 10 * 60 * 1000),
      },
    ]);
    stripeMocks.paymentIntentRetrieve.mockResolvedValue({
      id: "pi_test_1",
      status: "processing",
      currency: "gbp",
      metadata: { paymentId, orderId, market: "UK" },
    });

    const result = await reconcilePendingPayments({
      market: {
        market: "UK",
        currency: "GBP",
        taxMode: "VAT",
        paymentProvider: "stripe",
        addressCodeMode: "postcode",
        locale: "en-GB",
        timezone: "Europe/London",
        publicDomain: "uk.example.test",
        publicUrl: "https://uk.example.test",
      },
    });

    expect(result).toEqual({
      checked: 1,
      completed: 0,
      failed: 0,
      skipped: 1,
      errors: 0,
    });
    expect(dbMocks.paymentUpdate).not.toHaveBeenCalled();
    expect(dbMocks.orderUpdate).not.toHaveBeenCalled();
  });

  it("returns the active provider for the request market", async () => {
    const api = await appRequest();

    const ukResponse = await api.get("/api/v1/payment/provider");
    const inResponse = await api
      .get("/api/v1/payment/provider")
      .set("x-dk-market", "IN");

    expect(ukResponse.status).toBe(200);
    expect(ukResponse.body).toEqual({ data: { provider: "stripe" } });
    expect(inResponse.status).toBe(200);
    expect(inResponse.body).toEqual({ data: { provider: "razorpay" } });
  });

  it("creates a Stripe payment intent for an existing order", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(pendingOrder());
    dbMocks.paymentCreate.mockResolvedValue({
      id: paymentId,
      type: "full",
      status: "pending",
      amountMinor: 1500,
      currencyCode: "GBP",
      gateway: "stripe",
      metadata: null,
    });

    const response = await (await appRequest())
      .post("/api/v1/payment/intent")
      .set("Idempotency-Key", "idem-1")
      .send({
        orderPublicId,
        paymentType: "full",
        amountMinor: 1500,
        currencyCode: "GBP",
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      data: {
        paymentId,
        provider: "stripe",
        providerRef: "pi_test_1",
        clientSecret: "pi_secret_1",
      },
    });
    expect(stripeMocks.paymentIntentCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 1500,
        currency: "gbp",
        metadata: expect.objectContaining({ paymentId, market: "UK" }),
      }),
      { idempotencyKey: "idem-1" },
    );
    expect(dbMocks.paymentUpdate).toHaveBeenCalledWith({
      where: { id: paymentId },
      data: { gatewayReference: "pi_test_1" },
    });
  });

  it("keeps Razorpay as a typed not-implemented stub", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(pendingOrder({ market: "IN" }));
    dbMocks.paymentCreate.mockResolvedValue({
      id: paymentId,
      type: "full",
      status: "pending",
      amountMinor: 1500,
      currencyCode: "INR",
      gateway: "razorpay",
      metadata: null,
    });

    const response = await (await appRequest())
      .post("/api/v1/payment/intent")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "idem-razorpay")
      .send({
        orderPublicId,
        paymentType: "full",
        amountMinor: 1500,
        currencyCode: "INR",
      });

    expect(response.status).toBe(500);
    expect(response.body.error.message).toBe("Unexpected server error.");
  });

  it("rejects webhooks without the provider signature", async () => {
    const response = await (await appRequest())
      .post("/api/v1/payment/webhook/stripe")
      .set("content-type", "application/json")
      .send(Buffer.from("{}"));

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(stripeMocks.constructEvent).not.toHaveBeenCalled();
  });

  it("updates order balances once from a successful Stripe webhook", async () => {
    stripeMocks.constructEvent.mockReturnValue({
      id: "evt_success_1",
      type: "payment_intent.succeeded",
      created: 1_700_000_000,
      data: {
        object: {
          id: "pi_test_1",
          amount_received: 1000,
          currency: "gbp",
          metadata: { paymentId, orderId, market: "UK" },
        },
      },
    });
    dbMocks.paymentFindUnique.mockResolvedValue({
      id: paymentId,
      orderId,
      status: "pending",
      amountMinor: 1000,
      externalReference: null,
      order: pendingOrder({ paidMinor: 0, balanceDueMinor: 1000 }),
    });

    const response = await (await appRequest())
      .post("/api/v1/payment/webhook/stripe")
      .set("stripe-signature", "sig")
      .set("content-type", "application/json")
      .send(Buffer.from("{}"));

    expect(response.status).toBe(200);
    expect(dbMocks.paymentUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: paymentId },
        data: expect.objectContaining({ status: "completed" }),
      }),
    );
    expect(dbMocks.orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: orderId },
        data: expect.objectContaining({ paidMinor: 1000, balanceDueMinor: 0 }),
      }),
    );
  });

  it("marks an existing order-bound payment failed without cancelling the order", async () => {
    stripeMocks.constructEvent.mockReturnValue({
      id: "evt_failed_1",
      type: "payment_intent.payment_failed",
      created: 1_700_000_000,
      data: {
        object: {
          id: "pi_test_1",
          amount: 1000,
          currency: "gbp",
          metadata: { paymentId, orderId, market: "UK" },
          last_payment_error: {
            code: "card_declined",
            message: "The card was declined.",
          },
        },
      },
    });
    dbMocks.paymentFindUnique.mockResolvedValue({
      id: paymentId,
      orderId,
      status: "pending",
      amountMinor: 1000,
      externalReference: null,
      order: pendingOrder({ status: "placed" }),
    });

    const response = await (await appRequest())
      .post("/api/v1/payment/webhook/stripe")
      .set("stripe-signature", "sig")
      .set("content-type", "application/json")
      .send(Buffer.from("{}"));

    expect(response.status).toBe(200);
    expect(dbMocks.paymentUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: paymentId },
        data: expect.objectContaining({
          status: "failed",
          failureCode: "card_declined",
        }),
      }),
    );
    expect(dbMocks.orderUpdate).not.toHaveBeenCalled();
  });

  it("ignores duplicate successful webhooks for completed payments", async () => {
    stripeMocks.constructEvent.mockReturnValue({
      id: "evt_success_duplicate",
      type: "payment_intent.succeeded",
      created: 1_700_000_000,
      data: {
        object: {
          id: "pi_test_1",
          amount_received: 1000,
          currency: "gbp",
          metadata: { paymentId, orderId, market: "UK" },
        },
      },
    });
    dbMocks.paymentFindUnique.mockResolvedValue({
      id: paymentId,
      orderId,
      status: "completed",
      amountMinor: 1000,
      externalReference: "evt_success_original",
      order: pendingOrder({ paidMinor: 1000, balanceDueMinor: 0 }),
    });

    const response = await (await appRequest())
      .post("/api/v1/payment/webhook/stripe")
      .set("stripe-signature", "sig")
      .set("content-type", "application/json")
      .send(Buffer.from("{}"));

    expect(response.status).toBe(200);
    expect(dbMocks.orderUpdate).not.toHaveBeenCalled();
  });

  it("acknowledges unhandled Stripe events without touching the order", async () => {
    stripeMocks.constructEvent.mockReturnValue({
      id: "evt_charge_succeeded",
      type: "charge.succeeded",
      created: 1_700_000_000,
      data: { object: { id: "ch_test_1" } },
    });

    const response = await (await appRequest())
      .post("/api/v1/payment/webhook/stripe")
      .set("stripe-signature", "sig")
      .set("content-type", "application/json")
      .send(Buffer.from("{}"));

    expect(response.status).toBe(200);
    expect(response.body.data.kind).toBe("ignored");
    expect(dbMocks.paymentFindUnique).not.toHaveBeenCalled();
    expect(dbMocks.orderUpdate).not.toHaveBeenCalled();
  });

  it("splits refunds between Stripe and gift-card credit", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext(),
    );
    dbMocks.paymentFindUnique.mockResolvedValue(
      completedGatewayPayment({
        order: pendingOrder({
          market: "UK",
          payments: [
            {
              id: giftCardPaymentId,
              type: "gift_card",
              status: "completed",
              amountMinor: 1000,
              metadata: { giftCardId },
              refunds: [],
              giftCardEntries: [],
            },
          ],
        }),
      }),
    );
    dbMocks.giftCardFindFirst.mockResolvedValue({
      id: giftCardId,
      code: "GC100",
      currentBalanceMinor: 100,
    });
    dbMocks.refundCreate
      .mockResolvedValueOnce({ id: "refund-stripe" })
      .mockResolvedValueOnce({ id: "refund-gift" });

    const response = await (await appRequest())
      .post("/api/v1/payment/refund")
      .set("Idempotency-Key", "refund-split")
      .send({ paymentId, amountMinor: 2500, reason: "Customer request" });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      data: { providerRef: "re_test_1", status: "completed" },
    });
    expect(stripeMocks.refundCreate).toHaveBeenCalledWith(
      expect.objectContaining({ payment_intent: "pi_test_1", amount: 2000 }),
      { idempotencyKey: "refund-split" },
    );
    expect(dbMocks.refundCreate).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        data: expect.objectContaining({
          status: "initiated",
          idempotencyKey: "refund-split",
          attemptCount: 1,
        }),
      }),
    );
    expect(dbMocks.giftCardUpdate).toHaveBeenCalledWith({
      where: { id: giftCardId },
      data: { currentBalanceMinor: { increment: 500 }, status: "active" },
    });
    expect(dbMocks.giftCardLedgerCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          giftCardId,
          paymentId: giftCardPaymentId,
          entryType: "refund",
          amountMinor: 500,
          balanceAfterMinor: 600,
        }),
      }),
    );
  });

  it("returns handoff fallback details for a failed online-order payment intent", async () => {
    dbMocks.onlineOrderPaymentIntentFindFirst.mockResolvedValue(
      failedOnlineIntent(),
    );

    const response = await (await appRequest()).get(
      `/api/v1/payment/online-order-intent/${paymentId}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      paymentId,
      status: "failed",
      orderPublicId: null,
      failureMessage: "The card was declined.",
      amountMinor: 2000,
      currencyCode: "GBP",
      handoffMethod: "cod",
    });
  });

  it("offers pay-at-pickup handoff for a failed pickup online payment", async () => {
    dbMocks.onlineOrderPaymentIntentFindFirst.mockResolvedValue(
      failedOnlineIntent({
        requestJson: onlineOrderRequest({
          fulfillmentType: "pickup",
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
        }),
      }),
    );

    const response = await (await appRequest()).get(
      `/api/v1/payment/online-order-intent/${paymentId}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.data.handoffMethod).toBe("pay_at_pickup");
  });

  it("requires an Idempotency-Key to retry an online payment", async () => {
    const response = await (await appRequest()).post(
      `/api/v1/payment/online-order-intent/${paymentId}/retry`,
    );

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(dbMocks.onlineOrderPaymentIntentFindFirst).not.toHaveBeenCalled();
  });

  it("rejects retrying an online payment that already produced an order", async () => {
    dbMocks.onlineOrderPaymentIntentFindFirst.mockResolvedValue(
      failedOnlineIntent({ status: "completed", orderId }),
    );

    const response = await (await appRequest())
      .post(`/api/v1/payment/online-order-intent/${paymentId}/retry`)
      .set("Idempotency-Key", "retry-1");

    expect(response.status).toBe(422);
    expect(response.body.error.message).toBe(
      "This payment has already been completed.",
    );
  });

  it("rejects a handoff fallback once the intent already produced an order", async () => {
    dbMocks.onlineOrderPaymentIntentFindFirst.mockResolvedValue(
      failedOnlineIntent({ status: "completed", orderId }),
    );

    const response = await (await appRequest()).post(
      `/api/v1/payment/online-order-intent/${paymentId}/place-as-handoff`,
    );

    expect(response.status).toBe(422);
    expect(response.body.error.message).toBe(
      "This payment has already been completed.",
    );
  });

  it("supports partial gateway-only refunds", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext(),
    );
    dbMocks.paymentFindUnique.mockResolvedValue(completedGatewayPayment());

    const response = await (await appRequest())
      .post("/api/v1/payment/refund")
      .set("Idempotency-Key", "refund-partial")
      .send({ paymentId, amountMinor: 500 });

    expect(response.status).toBe(201);
    expect(stripeMocks.refundCreate).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 500 }),
      { idempotencyKey: "refund-partial" },
    );
    expect(dbMocks.giftCardLedgerCreate).not.toHaveBeenCalled();
  });
});
