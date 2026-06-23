import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
  createSuperAdminPromoCode: vi.fn(),
  deactivateSuperAdminPromoCode: vi.fn(),
  getSuperAdminGiftCardDetail: vi.fn(),
  getSuperAdminGiftCardReports: vi.fn(),
  getSuperAdminPromoCodeDetail: vi.fn(),
  getSuperAdminPromoReports: vi.fn(),
  getSuperAdminPromotionsOverview: vi.fn(),
  issueSuperAdminComplimentaryGiftCard: vi.fn(),
  listSuperAdminGiftCardDenominationConfigs: vi.fn(),
  listSuperAdminGiftCards: vi.fn(),
  listSuperAdminPromoCodes: vi.fn(),
  updateSuperAdminGiftCardDenominationConfig: vi.fn(),
  updateSuperAdminPromoCode: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/superadmin/promotions/promotions.service.js", () => ({
  createSuperAdminPromoCode: serviceMocks.createSuperAdminPromoCode,
  deactivateSuperAdminPromoCode: serviceMocks.deactivateSuperAdminPromoCode,
  getSuperAdminGiftCardDetail: serviceMocks.getSuperAdminGiftCardDetail,
  getSuperAdminGiftCardReports: serviceMocks.getSuperAdminGiftCardReports,
  getSuperAdminPromoCodeDetail: serviceMocks.getSuperAdminPromoCodeDetail,
  getSuperAdminPromoReports: serviceMocks.getSuperAdminPromoReports,
  getSuperAdminPromotionsOverview: serviceMocks.getSuperAdminPromotionsOverview,
  issueSuperAdminComplimentaryGiftCard:
    serviceMocks.issueSuperAdminComplimentaryGiftCard,
  listSuperAdminGiftCardDenominationConfigs:
    serviceMocks.listSuperAdminGiftCardDenominationConfigs,
  listSuperAdminGiftCards: serviceMocks.listSuperAdminGiftCards,
  listSuperAdminPromoCodes: serviceMocks.listSuperAdminPromoCodes,
  updateSuperAdminGiftCardDenominationConfig:
    serviceMocks.updateSuperAdminGiftCardDenominationConfig,
  updateSuperAdminPromoCode: serviceMocks.updateSuperAdminPromoCode,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_ctx: unknown, callback: () => unknown) => callback(),
  runWithPrismaUser: (_user: unknown, callback: () => unknown) => callback(),
  prisma: {},
  Prisma: { DbNull: Symbol("DbNull") },
}));

const superAdmin = createAuthorizationContext({
  hasAdminAccess: true,
  hasSuperAdminAccess: true,
  isGlobalSuperAdmin: true,
});

const outletAdmin = createAuthorizationContext({
  hasAdminAccess: true,
  hasSuperAdminAccess: false,
  isGlobalSuperAdmin: false,
});

const promoCode = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  code: "GLOBAL10",
  type: "promo",
  name: "Global 10%",
  description: null,
  organizationName: null,
  discountType: "percentage",
  amountMinor: null,
  percentageBasisPoints: 1000,
  maxDiscountMinor: 500,
  minimumOrderMinor: null,
  usageLimit: null,
  perUserLimit: null,
  market: "UK",
  outletId: null,
  outletName: null,
  brandId: null,
  brandName: null,
  validFrom: "2026-06-01T00:00:00.000Z",
  validTo: null,
  isActive: true,
  stats: { redemptionCount: 2, totalDiscountMinor: 700, revenueMinor: 6200 },
  createdAt: "2026-06-01T00:00:00.000Z",
  updatedAt: "2026-06-01T00:00:00.000Z",
};

const giftCard = {
  id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  code: "GC-IN-ABC123",
  issuedAtOutletId: "33333333-3333-4333-8333-333333333333",
  issuedAtOutletName: "Mumbai Outlet",
  recipientName: "Ops User",
  recipientEmail: "ops@example.com",
  initialBalanceMinor: 250000,
  currentBalanceMinor: 150000,
  currencyCode: "INR",
  market: "IN",
  status: "active",
  purchasedAt: "2026-06-01T00:00:00.000Z",
  activatedAt: "2026-06-01T00:00:00.000Z",
  createdAt: "2026-06-01T00:00:00.000Z",
  updatedAt: "2026-06-01T00:00:00.000Z",
};

const giftCardDetail = {
  ...giftCard,
  ledger: [
    {
      id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      entryType: "complimentary",
      amountMinor: 250000,
      balanceAfterMinor: 250000,
      note: "Service recovery",
      orderId: null,
      orderPublicId: null,
      paymentId: null,
      actorUserId: "11111111-1111-1111-1111-111111111111",
      createdAt: "2026-06-01T00:00:00.000Z",
    },
  ],
};

const denominationConfig = {
  id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  market: "IN",
  currencyCode: "INR",
  amountsMinor: [50000, 100000, 250000],
  isActive: true,
  createdAt: "2026-06-01T00:00:00.000Z",
  updatedAt: "2026-06-01T00:00:00.000Z",
};

describe("superadmin promotions routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(serviceMocks).forEach((mock) => mock.mockReset());
    authorizationMocks.readAuthorizationContext.mockResolvedValue(superAdmin);
  });

  it("rejects users without super admin access", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(outletAdmin);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/superadmin/promotions",
    );

    expect(response.status).toBe(403);
    expect(serviceMocks.getSuperAdminPromotionsOverview).not.toHaveBeenCalled();
  });

  it("returns the platform overview for the request market", async () => {
    const overview = {
      promoCodes: [promoCode],
      giftCards: [giftCard],
      promoReport: {
        market: "IN",
        promoCodeCount: 1,
        activePromoCodeCount: 1,
        redemptionCount: 0,
        totalDiscountMinor: 0,
        revenueMinor: 0,
      },
      giftCardReport: {
        market: "IN",
        giftCardCount: 1,
        activeGiftCardCount: 1,
        issuedMinor: 250000,
        outstandingBalanceMinor: 150000,
        redeemedMinor: 100000,
      },
      denominationConfig,
    };
    serviceMocks.getSuperAdminPromotionsOverview.mockResolvedValue(overview);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/promotions")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: overview });
    expect(serviceMocks.getSuperAdminPromotionsOverview).toHaveBeenCalledWith(
      "IN",
    );
  });

  it("creates a platform promo code for the request market", async () => {
    serviceMocks.createSuperAdminPromoCode.mockResolvedValue(promoCode);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/promotions/promo-codes")
      .set("x-dk-market", "IN")
      .send({
        code: "global10",
        type: "promo",
        name: "Global 10%",
        discountType: "percentage",
        percentageBasisPoints: 1000,
        outletId: "33333333-3333-4333-8333-333333333333",
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: promoCode });
    expect(serviceMocks.createSuperAdminPromoCode).toHaveBeenCalledWith(
      expect.objectContaining({
        authorization: superAdmin,
        requestMarket: "IN",
        input: expect.objectContaining({
          code: "GLOBAL10",
          outletId: "33333333-3333-4333-8333-333333333333",
        }),
      }),
    );
  });

  it("returns promo detail for the request market", async () => {
    serviceMocks.getSuperAdminPromoCodeDetail.mockResolvedValue(promoCode);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        "/api/v1/superadmin/promotions/promo-codes/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      )
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: promoCode });
    expect(serviceMocks.getSuperAdminPromoCodeDetail).toHaveBeenCalledWith(
      "IN",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    );
  });

  it("lists gift cards with filters for the request market", async () => {
    serviceMocks.listSuperAdminGiftCards.mockResolvedValue([giftCard]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        "/api/v1/superadmin/promotions/gift-cards?scope=redeemed&status=active&search=GC",
      )
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [giftCard] });
    expect(serviceMocks.listSuperAdminGiftCards).toHaveBeenCalledWith("IN", {
      scope: "redeemed",
      status: "active",
      search: "GC",
    });
  });

  it("updates gift card denomination config", async () => {
    serviceMocks.updateSuperAdminGiftCardDenominationConfig.mockResolvedValue(
      denominationConfig,
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .put("/api/v1/superadmin/promotions/gift-card-denominations")
      .set("x-dk-market", "IN")
      .send({
        currencyCode: "inr",
        amountsMinor: [250000, 50000, 100000],
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: denominationConfig });
    expect(
      serviceMocks.updateSuperAdminGiftCardDenominationConfig,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        authorization: superAdmin,
        market: "IN",
        input: {
          currencyCode: "INR",
          amountsMinor: [250000, 50000, 100000],
        },
      }),
    );
  });

  it("issues a complimentary gift card for the request market", async () => {
    serviceMocks.issueSuperAdminComplimentaryGiftCard.mockResolvedValue(
      giftCardDetail,
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/promotions/gift-cards/complimentary")
      .set("x-dk-market", "IN")
      .send({
        outletId: "33333333-3333-4333-8333-333333333333",
        amountMinor: 250000,
        currencyCode: "inr",
        recipientUserId: "99999999-9999-4999-8999-999999999999",
        note: "Service recovery",
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: giftCardDetail });
    expect(
      serviceMocks.issueSuperAdminComplimentaryGiftCard,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        authorization: superAdmin,
        market: "IN",
        input: expect.objectContaining({
          currencyCode: "INR",
          recipientUserId: "99999999-9999-4999-8999-999999999999",
        }),
      }),
    );
  });

  it("rejects market filters on market-instance APIs", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/superadmin/promotions?market=IN",
    );

    expect(response.status).toBe(422);
    expect(serviceMocks.getSuperAdminPromotionsOverview).not.toHaveBeenCalled();
  });

  it("rejects invalid denomination payloads", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .put("/api/v1/superadmin/promotions/gift-card-denominations")
      .set("x-dk-market", "IN")
      .send({ currencyCode: "INR", amountsMinor: [] });

    expect(response.status).toBe(422);
    expect(
      serviceMocks.updateSuperAdminGiftCardDenominationConfig,
    ).not.toHaveBeenCalled();
  });
});
