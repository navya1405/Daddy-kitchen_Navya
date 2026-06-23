import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

process.env.STRIPE_SECRET_KEY ??= "sk_test_gift_card";
process.env.STRIPE_WEBHOOK_SECRET ??= "whsec_gift_card";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const notificationMocks = vi.hoisted(() => ({
  notifyGiftCardIssued: vi.fn(),
  notifyPaymentSucceeded: vi.fn(),
  notifyPaymentFailed: vi.fn(),
  notifyRefundCreated: vi.fn(),
  notifyRefundStatusChanged: vi.fn(),
}));

const stripeMocks = vi.hoisted(() => ({
  paymentIntentCreate: vi.fn(),
  refundCreate: vi.fn(),
  constructEvent: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  denominationFindUnique: vi.fn(),
  userFindFirst: vi.fn(),
  purchaseCreate: vi.fn(),
  purchaseUpdate: vi.fn(),
  purchaseUpdateMany: vi.fn(),
  purchaseFindFirst: vi.fn(),
  giftCardFindFirst: vi.fn(),
  giftCardCreate: vi.fn(),
  giftCardLedgerCreate: vi.fn(),
  paymentFindUnique: vi.fn(),
  paymentFindFirst: vi.fn(),
  transaction: vi.fn(async (callback: (tx: unknown) => unknown) =>
    callback(mockPrisma),
  ),
}));

const mockPrisma = vi.hoisted(() => ({
  giftCardDenominationConfig: {
    findUnique: dbMocks.denominationFindUnique,
  },
  user: {
    findFirst: dbMocks.userFindFirst,
  },
  giftCardPurchase: {
    create: dbMocks.purchaseCreate,
    update: dbMocks.purchaseUpdate,
    updateMany: dbMocks.purchaseUpdateMany,
    findFirst: dbMocks.purchaseFindFirst,
  },
  giftCard: {
    findFirst: dbMocks.giftCardFindFirst,
    create: dbMocks.giftCardCreate,
  },
  giftCardLedger: {
    create: dbMocks.giftCardLedgerCreate,
  },
  payment: {
    findUnique: dbMocks.paymentFindUnique,
    findFirst: dbMocks.paymentFindFirst,
  },
  $transaction: dbMocks.transaction,
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/notifications/notification-events.js", () => ({
  notifyGiftCardIssued: notificationMocks.notifyGiftCardIssued,
  notifyPaymentSucceeded: notificationMocks.notifyPaymentSucceeded,
  notifyPaymentFailed: notificationMocks.notifyPaymentFailed,
  notifyRefundCreated: notificationMocks.notifyRefundCreated,
  notifyRefundStatusChanged: notificationMocks.notifyRefundStatusChanged,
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
      paymentIntents: { create: stripeMocks.paymentIntentCreate },
      refunds: { create: stripeMocks.refundCreate },
      webhooks: { constructEvent: stripeMocks.constructEvent },
    };
  }),
}));

const purchaserUserId = "11111111-1111-1111-1111-111111111111";
const recipientUserId = "22222222-2222-4222-8222-222222222222";
const purchaseId = "33333333-3333-4333-8333-333333333333";
const giftCardId = "44444444-4444-4444-8444-444444444444";

function activeDenominationConfig() {
  return {
    market: "UK",
    currencyCode: "GBP",
    amountsMinor: [1000, 2500, 5000],
    isActive: true,
  };
}

function pendingPurchase(overrides: Record<string, unknown> = {}) {
  return {
    id: purchaseId,
    purchaserUserId,
    recipientUserId,
    recipientName: "Friend",
    recipientEmail: "friend@example.com",
    message: null,
    amountMinor: 2500,
    currencyCode: "GBP",
    market: "UK",
    status: "pending",
    gateway: "stripe",
    gatewayReference: "pi_gc_1",
    giftCardId: null,
    ...overrides,
  };
}

async function appRequest() {
  const { createApp } = await import("@/app.js");
  return request(createApp());
}

describe("gift card purchase", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        user: {
          id: purchaserUserId,
          name: "Buyer",
          email: "buyer@example.com",
        },
      }),
    );
    dbMocks.transaction.mockImplementation(async (callback) =>
      callback(mockPrisma),
    );
    stripeMocks.paymentIntentCreate.mockResolvedValue({
      id: "pi_gc_1",
      client_secret: "secret_gc_1",
    });
  });

  describe("POST /account/gift-cards/purchase", () => {
    it("creates a pending purchase and Stripe intent in a Stripe market", async () => {
      dbMocks.denominationFindUnique.mockResolvedValue(
        activeDenominationConfig(),
      );
      dbMocks.userFindFirst.mockResolvedValue({
        id: recipientUserId,
        name: "Friend",
        email: "friend@example.com",
      });
      dbMocks.purchaseCreate.mockResolvedValue({ id: purchaseId });

      const response = await (await appRequest())
        .post("/api/v1/account/gift-cards/purchase")
        .set("x-dk-market", "UK")
        .set("Idempotency-Key", "gc-idem-1")
        .send({
          amountMinor: 2500,
          recipientEmail: "Friend@Example.com",
          message: "Enjoy!",
        });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        data: {
          purchaseId,
          provider: "stripe",
          providerRef: "pi_gc_1",
          clientSecret: "secret_gc_1",
        },
      });
      // No GiftCard is minted at intent time — only on webhook success.
      expect(dbMocks.giftCardCreate).not.toHaveBeenCalled();
      expect(dbMocks.purchaseCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            purchaserUserId,
            recipientUserId,
            amountMinor: 2500,
            currencyCode: "GBP",
            market: "UK",
            status: "pending",
            gateway: "stripe",
          }),
        }),
      );
      expect(stripeMocks.paymentIntentCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 2500,
          currency: "gbp",
          metadata: expect.objectContaining({
            giftCardPurchaseId: purchaseId,
            kind: "gift_card_purchase",
            paymentId: purchaseId,
            market: "UK",
          }),
        }),
        { idempotencyKey: "gc-idem-1" },
      );
      expect(dbMocks.purchaseUpdate).toHaveBeenCalledWith({
        where: { id: purchaseId },
        data: { gatewayReference: "pi_gc_1" },
      });
    });

    it("rejects an amount that is not an active denomination", async () => {
      dbMocks.denominationFindUnique.mockResolvedValue(
        activeDenominationConfig(),
      );

      const response = await (await appRequest())
        .post("/api/v1/account/gift-cards/purchase")
        .set("x-dk-market", "UK")
        .set("Idempotency-Key", "gc-idem-bad-amount")
        .send({ amountMinor: 9999, recipientEmail: "friend@example.com" });

      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(dbMocks.purchaseCreate).not.toHaveBeenCalled();
      expect(stripeMocks.paymentIntentCreate).not.toHaveBeenCalled();
    });

    it("rejects a recipient email with no registered account", async () => {
      dbMocks.denominationFindUnique.mockResolvedValue(
        activeDenominationConfig(),
      );
      dbMocks.userFindFirst.mockResolvedValue(null);

      const response = await (await appRequest())
        .post("/api/v1/account/gift-cards/purchase")
        .set("x-dk-market", "UK")
        .set("Idempotency-Key", "gc-idem-no-account")
        .send({ amountMinor: 2500, recipientEmail: "ghost@example.com" });

      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(dbMocks.purchaseCreate).not.toHaveBeenCalled();
      expect(stripeMocks.paymentIntentCreate).not.toHaveBeenCalled();
    });

    it("refuses to sell in a non-Stripe market (IN)", async () => {
      const response = await (await appRequest())
        .post("/api/v1/account/gift-cards/purchase")
        .set("x-dk-market", "IN")
        .set("Idempotency-Key", "gc-idem-in")
        .send({ amountMinor: 2500, recipientEmail: "friend@example.com" });

      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(dbMocks.denominationFindUnique).not.toHaveBeenCalled();
      expect(dbMocks.purchaseCreate).not.toHaveBeenCalled();
    });
  });

  describe("GET /account/gift-cards/denominations", () => {
    it("returns enabled denominations in a Stripe market", async () => {
      dbMocks.denominationFindUnique.mockResolvedValue(
        activeDenominationConfig(),
      );

      const response = await (await appRequest())
        .get("/api/v1/account/gift-cards/denominations")
        .set("x-dk-market", "UK");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        data: {
          currencyCode: "GBP",
          amountsMinor: [1000, 2500, 5000],
          enabled: true,
        },
      });
    });

    it("returns disabled denominations in a non-Stripe market", async () => {
      dbMocks.denominationFindUnique.mockResolvedValue({
        ...activeDenominationConfig(),
        market: "IN",
        currencyCode: "INR",
      });

      const response = await (await appRequest())
        .get("/api/v1/account/gift-cards/denominations")
        .set("x-dk-market", "IN");

      expect(response.status).toBe(200);
      expect(response.body.data.enabled).toBe(false);
    });
  });

  describe("webhook fulfilment", () => {
    function succeededEvent() {
      stripeMocks.constructEvent.mockReturnValue({
        id: "evt_gc_success",
        type: "payment_intent.succeeded",
        created: 1_700_000_000,
        data: {
          object: {
            id: "pi_gc_1",
            amount_received: 2500,
            currency: "gbp",
            metadata: {
              paymentId: purchaseId,
              giftCardPurchaseId: purchaseId,
              kind: "gift_card_purchase",
              market: "UK",
            },
          },
        },
      });
    }

    it("mints exactly one gift card and emails the recipient on success", async () => {
      succeededEvent();
      dbMocks.paymentFindUnique.mockResolvedValue(null);
      dbMocks.paymentFindFirst.mockResolvedValue(null);
      dbMocks.purchaseFindFirst.mockResolvedValue(pendingPurchase());
      dbMocks.purchaseUpdateMany.mockResolvedValue({ count: 1 });
      dbMocks.giftCardFindFirst.mockResolvedValue(null);
      dbMocks.giftCardCreate.mockResolvedValue({
        id: giftCardId,
        code: "GC-UK-ABCDE",
      });

      const response = await (await appRequest())
        .post("/api/v1/payment/webhook/stripe")
        .set("stripe-signature", "sig")
        .set("content-type", "application/json")
        .send(Buffer.from("{}"));

      expect(response.status).toBe(200);
      expect(dbMocks.purchaseUpdateMany).toHaveBeenCalledWith({
        where: { id: purchaseId, status: "pending" },
        data: expect.objectContaining({ status: "paid" }),
      });
      expect(dbMocks.giftCardCreate).toHaveBeenCalledTimes(1);
      expect(dbMocks.giftCardCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            recipientUserId,
            recipientEmail: "friend@example.com",
            initialBalanceMinor: 2500,
            currentBalanceMinor: 2500,
            currencyCode: "GBP",
            market: "UK",
            status: "active",
          }),
        }),
      );
      expect(dbMocks.giftCardLedgerCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            giftCardId,
            entryType: "purchase",
            amountMinor: 2500,
            balanceAfterMinor: 2500,
          }),
        }),
      );
      expect(dbMocks.purchaseUpdate).toHaveBeenCalledWith({
        where: { id: purchaseId },
        data: { giftCardId },
      });
      expect(notificationMocks.notifyGiftCardIssued).toHaveBeenCalledWith({
        market: "UK",
        giftCardId,
      });
    });

    it("does not mint a second card for an already fulfilled purchase", async () => {
      succeededEvent();
      dbMocks.paymentFindUnique.mockResolvedValue(null);
      dbMocks.paymentFindFirst.mockResolvedValue(null);
      dbMocks.purchaseFindFirst.mockResolvedValue(
        pendingPurchase({ status: "paid", giftCardId }),
      );

      const response = await (await appRequest())
        .post("/api/v1/payment/webhook/stripe")
        .set("stripe-signature", "sig")
        .set("content-type", "application/json")
        .send(Buffer.from("{}"));

      expect(response.status).toBe(200);
      expect(dbMocks.purchaseUpdateMany).not.toHaveBeenCalled();
      expect(dbMocks.giftCardCreate).not.toHaveBeenCalled();
      expect(notificationMocks.notifyGiftCardIssued).not.toHaveBeenCalled();
    });

    it("marks the purchase failed and mints no card on payment failure", async () => {
      stripeMocks.constructEvent.mockReturnValue({
        id: "evt_gc_failed",
        type: "payment_intent.payment_failed",
        created: 1_700_000_000,
        data: {
          object: {
            id: "pi_gc_1",
            amount: 2500,
            currency: "gbp",
            metadata: { paymentId: purchaseId, market: "UK" },
            last_payment_error: { message: "Card declined" },
          },
        },
      });
      dbMocks.paymentFindUnique.mockResolvedValue(null);
      dbMocks.paymentFindFirst.mockResolvedValue(null);
      dbMocks.purchaseFindFirst.mockResolvedValue(pendingPurchase());
      dbMocks.purchaseUpdateMany.mockResolvedValue({ count: 1 });

      const response = await (await appRequest())
        .post("/api/v1/payment/webhook/stripe")
        .set("stripe-signature", "sig")
        .set("content-type", "application/json")
        .send(Buffer.from("{}"));

      expect(response.status).toBe(200);
      expect(dbMocks.purchaseUpdateMany).toHaveBeenCalledWith({
        where: { id: purchaseId, status: "pending" },
        data: expect.objectContaining({
          status: "failed",
          failureMessage: "Card declined",
        }),
      });
      expect(dbMocks.giftCardCreate).not.toHaveBeenCalled();
      expect(notificationMocks.notifyGiftCardIssued).not.toHaveBeenCalled();
    });
  });
});
