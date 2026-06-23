import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const promotionsServiceMocks = vi.hoisted(() => ({
  createAdminPromoCode: vi.fn(),
  deactivateAdminPromoCode: vi.fn(),
  getAdminGiftCardDetail: vi.fn(),
  issueComplimentaryGiftCard: vi.fn(),
  listAdminGiftCards: vi.fn(),
  listAdminPromoCodes: vi.fn(),
  updateAdminPromoCode: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/promotions/promotions.service.js", () => ({
  createAdminPromoCode: promotionsServiceMocks.createAdminPromoCode,
  deactivateAdminPromoCode: promotionsServiceMocks.deactivateAdminPromoCode,
  getAdminGiftCardDetail: promotionsServiceMocks.getAdminGiftCardDetail,
  issueComplimentaryGiftCard: promotionsServiceMocks.issueComplimentaryGiftCard,
  listAdminGiftCards: promotionsServiceMocks.listAdminGiftCards,
  listAdminPromoCodes: promotionsServiceMocks.listAdminPromoCodes,
  updateAdminPromoCode: promotionsServiceMocks.updateAdminPromoCode,
}));

describe("admin promotions routes", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const promoCode = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    code: "SUMMER10",
    type: "promo",
    name: "Summer 10%",
    description: "Summer launch offer",
    organizationName: null,
    discountType: "percentage",
    amountMinor: null,
    percentageBasisPoints: 1000,
    maxDiscountMinor: 500,
    minimumOrderMinor: 1500,
    usageLimit: 100,
    perUserLimit: 1,
    market: "UK",
    outletId: "33333333-3333-3333-3333-333333333333",
    outletName: "London Outlet",
    brandId: null,
    brandName: null,
    validFrom: "2026-06-01T00:00:00.000Z",
    validTo: null,
    isActive: true,
    stats: {
      redemptionCount: 2,
      totalDiscountMinor: 700,
      revenueMinor: 6200,
    },
    createdAt: "2026-06-01T00:00:00.000Z",
    updatedAt: "2026-06-01T00:00:00.000Z",
  };

  const giftCard = {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    code: "GC-UK-ABC123",
    issuedAtOutletId: "33333333-3333-3333-3333-333333333333",
    issuedAtOutletName: "London Outlet",
    recipientName: "Ops User",
    recipientEmail: "ops@example.com",
    initialBalanceMinor: 2500,
    currentBalanceMinor: 1500,
    currencyCode: "GBP",
    market: "UK",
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
        entryType: "redemption",
        amountMinor: 1000,
        balanceAfterMinor: 1500,
        note: "Redeemed at checkout.",
        orderId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
        orderPublicId: "cm_order_1",
        paymentId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        actorUserId: null,
        createdAt: "2026-06-02T00:00:00.000Z",
      },
    ],
  };

  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(promotionsServiceMocks).forEach((mock) => mock.mockReset());
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      authorization,
    );
  });

  it("lists promo codes for the requested admin market", async () => {
    promotionsServiceMocks.listAdminPromoCodes.mockResolvedValue([promoCode]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/promotions/promo-codes")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [promoCode] });
    expect(promotionsServiceMocks.listAdminPromoCodes).toHaveBeenCalledWith(
      authorization,
      "UK",
    );
  });

  it("creates a promo code", async () => {
    promotionsServiceMocks.createAdminPromoCode.mockResolvedValue(promoCode);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/promotions/promo-codes")
      .send({
        code: "summer10",
        type: "promo",
        name: "Summer 10%",
        description: "Summer launch offer",
        discountType: "percentage",
        percentageBasisPoints: 1000,
        maxDiscountMinor: 500,
        minimumOrderMinor: 1500,
        usageLimit: 100,
        perUserLimit: 1,
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: promoCode });
    expect(promotionsServiceMocks.createAdminPromoCode).toHaveBeenCalledWith(
      expect.objectContaining({
        authorization,
        market: "UK",
        input: expect.objectContaining({ code: "SUMMER10" }),
      }),
    );
  });

  it("rejects invalid promo code payloads", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/promotions/promo-codes")
      .send({
        code: "BADPERCENT",
        type: "promo",
        name: "Bad percent",
        discountType: "percentage",
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(promotionsServiceMocks.createAdminPromoCode).not.toHaveBeenCalled();
  });

  it("updates a promo code", async () => {
    promotionsServiceMocks.updateAdminPromoCode.mockResolvedValue({
      ...promoCode,
      isActive: false,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch(
        "/api/v1/admin/promotions/promo-codes/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      )
      .send({ isActive: false });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { ...promoCode, isActive: false } });
    expect(promotionsServiceMocks.updateAdminPromoCode).toHaveBeenCalledWith(
      expect.objectContaining({
        authorization,
        market: "UK",
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        input: { isActive: false },
      }),
    );
  });

  it("deactivates a promo code", async () => {
    promotionsServiceMocks.deactivateAdminPromoCode.mockResolvedValue({
      ...promoCode,
      isActive: false,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).post(
      "/api/v1/admin/promotions/promo-codes/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/deactivate",
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { ...promoCode, isActive: false } });
    expect(
      promotionsServiceMocks.deactivateAdminPromoCode,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        authorization,
        market: "UK",
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      }),
    );
  });

  it("lists gift cards with parsed filters", async () => {
    promotionsServiceMocks.listAdminGiftCards.mockResolvedValue([giftCard]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/admin/promotions/gift-cards?scope=redeemed&status=active&search=GC",
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [giftCard] });
    expect(promotionsServiceMocks.listAdminGiftCards).toHaveBeenCalledWith({
      authorization,
      market: "UK",
      query: { scope: "redeemed", status: "active", search: "GC" },
    });
  });

  it("gets gift card detail", async () => {
    promotionsServiceMocks.getAdminGiftCardDetail.mockResolvedValue(
      giftCardDetail,
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/admin/promotions/gift-cards/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: giftCardDetail });
    expect(promotionsServiceMocks.getAdminGiftCardDetail).toHaveBeenCalledWith({
      authorization,
      market: "UK",
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    });
  });

  it("issues a complimentary gift card to a selected account", async () => {
    promotionsServiceMocks.issueComplimentaryGiftCard.mockResolvedValue(
      giftCardDetail,
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/promotions/gift-cards/complimentary")
      .send({
        amountMinor: 2500,
        currencyCode: "gbp",
        recipientUserId: "99999999-9999-4999-8999-999999999999",
        note: "Service recovery",
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: giftCardDetail });
    expect(
      promotionsServiceMocks.issueComplimentaryGiftCard,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        authorization,
        market: "UK",
        input: expect.objectContaining({
          currencyCode: "GBP",
          recipientUserId: "99999999-9999-4999-8999-999999999999",
        }),
      }),
    );
  });

  it("rejects a complimentary gift card without a recipient account", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/admin/promotions/gift-cards/complimentary")
      .send({
        amountMinor: 2500,
        currencyCode: "gbp",
        note: "Service recovery",
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(
      promotionsServiceMocks.issueComplimentaryGiftCard,
    ).not.toHaveBeenCalled();
  });
});
