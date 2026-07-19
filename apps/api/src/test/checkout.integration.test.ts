import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  outletFindFirst: vi.fn(),
  outletFindMany: vi.fn(),
  menuItemFindMany: vi.fn(),
  pricingRuleFindMany: vi.fn(),
  promoCodeFindFirst: vi.fn(),
  promoUsageCount: vi.fn(),
  giftCardFindFirst: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_context: unknown, callback: () => unknown) =>
    callback(),
  runWithPrismaUser: (
    _userId: string | null | undefined,
    callback: () => unknown,
  ) => callback(),
  prisma: {
    outlet: {
      findFirst: dbMocks.outletFindFirst,
      findMany: dbMocks.outletFindMany,
    },
    menuItem: {
      findMany: dbMocks.menuItemFindMany,
    },
    pricingRule: {
      findMany: dbMocks.pricingRuleFindMany,
    },
    promoCode: {
      findFirst: dbMocks.promoCodeFindFirst,
    },
    promoUsage: {
      count: dbMocks.promoUsageCount,
    },
    giftCard: {
      findFirst: dbMocks.giftCardFindFirst,
    },
  },
  Prisma: {
    DbNull: Symbol("DbNull"),
    QueryMode: {
      insensitive: "insensitive",
    },
  },
}));

const outletId = "33333333-3333-4333-8333-333333333333";
const zoneId = "44444444-4444-4444-8444-444444444444";
const itemId = "77777777-7777-4777-8777-777777777777";
const alwaysOpenSchedule = Object.fromEntries(
  ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((day) => [day, ["00:00-23:59"]]),
);

function decimal(value: number) {
  return { toNumber: () => value };
}

function outletMetadata(zoneOverrides: Record<string, unknown> = {}) {
  return {
    id: outletId,
    code: "VIZAG-01",
    name: "Vizag Outlet",
    market: "IN",
    city: "Visakhapatnam",
    address: "Beach Road",
    postalCode: "530001",
    timezone: "Asia/Kolkata",
    latitude: decimal(17.6868),
    longitude: decimal(83.2185),
    defaultDeliveryRadiusKm: decimal(5),
    operatingHours: alwaysOpenSchedule,
    orderingOverride: null,
    orderingOverrideUntil: null,
    deliveryZones: [
      {
        id: zoneId,
        type: "postal_code",
        code: "530001",
        name: "Core Postal Zone",
        radiusKm: null,
        polygon: null,
        feeMinor: 3000,
        minimumOrderMinor: 500,
        estimatedMinutes: 35,
        sortOrder: 0,
        isDefault: true,
        ...zoneOverrides,
      },
    ],
  };
}

function serviceabilityOutlet(zoneOverrides: Record<string, unknown> = {}) {
  return {
    id: outletId,
    code: "VIZAG-01",
    name: "Vizag Outlet",
    latitude: decimal(17.6868),
    longitude: decimal(83.2185),
    defaultDeliveryRadiusKm: decimal(5),
    deliveryZones: [
      {
        id: zoneId,
        type: "postal_code",
        code: "530001",
        radiusKm: null,
        polygon: null,
        feeMinor: 3000,
        minimumOrderMinor: 500,
        estimatedMinutes: 35,
        sortOrder: 0,
        isDefault: true,
        ...zoneOverrides,
      },
    ],
  };
}

function menuItem(priceMinor = 540) {
  return {
    id: itemId,
    kitchenId: "55555555-5555-4555-8555-555555555555",
    brandId: "66666666-6666-4666-8666-666666666666",
    categoryId: "88888888-8888-4888-8888-888888888888",
    name: "Paneer 65 Skewers",
    slug: "paneer-65-skewers",
    description: "Fiery paneer skewers",
    imageUrl: "https://example.com/paneer-65.jpg",
    priceMinor,
    currencyCode: "INR",
    foodType: "veg",
    allergens: ["milk"],
    dietaryTags: ["spicy"],
    isDeliveryAvailable: true,
    isPickupAvailable: true,
    isWalkInAvailable: true,
    isPreOrderOnly: false,
    preOrderMode: null,
    availableFromDate: null,
    availableToDate: null,
    sortOrder: 2,
    category: {
      id: "88888888-8888-4888-8888-888888888888",
      kitchenId: "55555555-5555-4555-8555-555555555555",
      brandId: "66666666-6666-4666-8666-666666666666",
      name: "Street Bites",
      slug: "street-bites",
      description: "Street food favourites",
      sortOrder: 0,
    },
  };
}

function quoteBody(overrides: Record<string, unknown> = {}) {
  return {
    outletCode: "VIZAG-01",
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
    items: [{ menuItemId: itemId, quantity: 2 }],
    ...overrides,
  };
}

describe("public checkout quote route", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);
    dbMocks.outletFindFirst.mockReset();
    dbMocks.outletFindMany.mockReset();
    dbMocks.menuItemFindMany.mockReset();
    dbMocks.pricingRuleFindMany.mockReset();
    dbMocks.promoCodeFindFirst.mockReset();
    dbMocks.promoUsageCount.mockReset();
    dbMocks.giftCardFindFirst.mockReset();
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
    dbMocks.promoCodeFindFirst.mockResolvedValue(null);
    dbMocks.promoUsageCount.mockResolvedValue(0);
    dbMocks.giftCardFindFirst.mockResolvedValue(null);
  });

  it("quotes a delivery checkout with serviceability fee and totals", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValue([menuItem()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(quoteBody());

    expect(response.status).toBe(200);
    expect(response.body.data.totals).toEqual({
      subtotalMinor: 1080,
      deliveryFeeMinor: 3000,
      taxMinor: 0,
      feeMinor: 0,
      discountMinor: 0,
      giftCardMinor: 0,
      donationMinor: 0,
      totalMinor: 4080,
      balanceDueMinor: 4080,
      minimumOrderMinor: 500,
      minimumOrderMet: true,
      maximumOrderMinor: 5000000,
      maximumOrderMet: true,
    });
    expect(response.body.data.serviceability).toEqual({
      serviceable: true,
      outlet: {
        id: outletId,
        code: "VIZAG-01",
        name: "Vizag Outlet",
      },
      zone: {
        id: zoneId,
        type: "postal_code",
        feeMinor: 3000,
        minimumOrderMinor: 500,
        estimatedMinutes: 35,
      },
    });
    expect(response.body.data.canPlaceOrder).toBe(true);
    expect(response.body.data.cart.availability).toEqual(
      expect.objectContaining({
        open: true,
        instantOrderingOpen: true,
        preorderOrderingOpen: true,
        reason: "open",
        source: "schedule",
        timezone: "Asia/Kolkata",
      }),
    );
  });

  it("quotes a delivery checkout with a serviceable postal code and no coordinates", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValue([menuItem()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(quoteBody({ latitude: undefined, longitude: undefined }));

    expect(response.status).toBe(200);
    expect(response.body.data.totals.deliveryFeeMinor).toBe(3000);
    expect(response.body.data.totals.minimumOrderMinor).toBe(500);
    expect(response.body.data.serviceability).toEqual(
      expect.objectContaining({ serviceable: true }),
    );
    expect(response.body.data.canPlaceOrder).toBe(true);
  });

  it("blocks delivery checkout before postal-code serviceability is available", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.menuItemFindMany.mockResolvedValue([menuItem()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(
        quoteBody({
          customer: undefined,
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
        }),
      );

    expect(response.status).toBe(200);
    expect(response.body.data.totals.deliveryFeeMinor).toBe(0);
    expect(response.body.data.totals.minimumOrderMinor).toBe(0);
    expect(response.body.data.warnings).toContain(
      "Enter a delivery postal code to confirm serviceability.",
    );
    expect(response.body.data.serviceability).toEqual({
      serviceable: false,
      reason: "Delivery requires a serviceable postal code.",
      outlet: null,
      zone: null,
    });
    expect(response.body.data.canPlaceOrder).toBe(false);
    expect(dbMocks.outletFindMany).not.toHaveBeenCalled();
  });

  it("quotes gift card redemption after the total is calculated", async () => {
    const redeemerUserId = "55555555-5555-4555-8555-555555555555";
    authorizationMocks.readAuthorizationContext.mockResolvedValue({
      user: { id: redeemerUserId, name: "Buyer", email: "buyer@example.com" },
      memberships: [],
      accessibleOutlets: [],
      hasAdminAccess: false,
      hasSuperAdminAccess: false,
      isGlobalSuperAdmin: false,
    });
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValue([menuItem()]);
    dbMocks.giftCardFindFirst.mockResolvedValue({
      id: "99999999-9999-4999-8999-999999999999",
      code: "GIFT1000",
      market: "IN",
      currencyCode: "INR",
      status: "active",
      currentBalanceMinor: 1000,
      expiresAt: null,
      recipientUserId: redeemerUserId,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(quoteBody({ giftCardCode: "GIFT1000" }));

    expect(response.status).toBe(200);
    expect(response.body.data.totals).toEqual(
      expect.objectContaining({
        totalMinor: 4080,
        giftCardMinor: 1000,
        balanceDueMinor: 3080,
      }),
    );
    expect(dbMocks.giftCardFindFirst).toHaveBeenCalledWith({
      where: {
        code: { equals: "GIFT1000", mode: "insensitive" },
        deletedAt: null,
      },
    });
  });

  it("quotes stacked gift card redemptions", async () => {
    const redeemerUserId = "55555555-5555-4555-8555-555555555555";
    authorizationMocks.readAuthorizationContext.mockResolvedValue({
      user: { id: redeemerUserId, name: "Buyer", email: "buyer@example.com" },
      memberships: [],
      accessibleOutlets: [],
      hasAdminAccess: false,
      hasSuperAdminAccess: false,
      isGlobalSuperAdmin: false,
    });
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValue([menuItem()]);
    dbMocks.giftCardFindFirst
      .mockResolvedValueOnce({
        id: "99999999-9999-4999-8999-999999999999",
        code: "GIFT300A",
        market: "IN",
        currencyCode: "INR",
        status: "active",
        currentBalanceMinor: 300,
        expiresAt: null,
        recipientUserId: redeemerUserId,
      })
      .mockResolvedValueOnce({
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        code: "GIFT300B",
        market: "IN",
        currencyCode: "INR",
        status: "active",
        currentBalanceMinor: 300,
        expiresAt: null,
        recipientUserId: redeemerUserId,
      });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(quoteBody({ giftCardCodes: ["GIFT300A", "GIFT300B"] }));

    expect(response.status).toBe(200);
    expect(response.body.data.totals).toEqual(
      expect.objectContaining({
        totalMinor: 4080,
        giftCardMinor: 600,
        balanceDueMinor: 3480,
      }),
    );
    expect(dbMocks.giftCardFindFirst).toHaveBeenCalledTimes(2);
  });

  it("blocks order placement when quoted items are unavailable", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValue([]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(quoteBody());

    expect(response.status).toBe(200);
    expect(response.body.data.cart.unavailableItems).toEqual([
      {
        menuItemId: itemId,
        reason:
          "Item is no longer available for this outlet or fulfillment type.",
      },
    ]);
    expect(response.body.data.canPlaceOrder).toBe(false);
  });

  it("blocks order placement when delivery minimum is not met", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(
      outletMetadata({ minimumOrderMinor: 2000 }),
    );
    dbMocks.outletFindMany.mockResolvedValue([
      serviceabilityOutlet({ minimumOrderMinor: 2000 }),
    ]);
    dbMocks.menuItemFindMany.mockResolvedValue([menuItem(540)]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(quoteBody({ items: [{ menuItemId: itemId, quantity: 1 }] }));

    expect(response.status).toBe(200);
    expect(response.body.data.totals.minimumOrderMinor).toBe(2000);
    expect(response.body.data.totals.minimumOrderMet).toBe(false);
    expect(response.body.data.canPlaceOrder).toBe(false);
    expect(response.body.data.warnings).toContain(
      "Cart subtotal is below the current minimum order.",
    );
  });

  it("quotes pickup without delivery fee or serviceability", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.menuItemFindMany.mockResolvedValue([menuItem()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(
        quoteBody({
          fulfillmentType: "pickup",
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
        }),
      );

    expect(response.status).toBe(200);
    expect(response.body.data.serviceability).toBeNull();
    expect(response.body.data.totals).toEqual({
      subtotalMinor: 1080,
      deliveryFeeMinor: 0,
      taxMinor: 0,
      feeMinor: 0,
      discountMinor: 0,
      giftCardMinor: 0,
      donationMinor: 0,
      totalMinor: 1080,
      balanceDueMinor: 1080,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
      maximumOrderMinor: 5000000,
      maximumOrderMet: true,
    });
    expect(dbMocks.outletFindMany).not.toHaveBeenCalled();
    expect(response.body.data.canPlaceOrder).toBe(true);
  });

  it("uses signed-in context for account-limited coupons", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        user: {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Signed In User",
          email: "signedin@example.com",
        },
      }),
    );
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValue([menuItem()]);
    dbMocks.promoCodeFindFirst.mockResolvedValue({
      id: "99999999-9999-4999-8999-999999999999",
      code: "SAVE75",
      name: "Save 75",
      market: "IN",
      outletId: null,
      brandId: null,
      discountType: "fixed_amount",
      amountMinor: 75,
      percentageBasisPoints: null,
      maxDiscountMinor: null,
      minimumOrderMinor: 100,
      usageLimit: null,
      perUserLimit: 1,
      validFrom: new Date("2026-01-01T00:00:00.000Z"),
      validTo: null,
      isActive: true,
      deletedAt: null,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(quoteBody({ couponCode: "SAVE75" }));

    expect(response.status).toBe(200);
    expect(response.body.data.totals.discountMinor).toBe(75);
    expect(response.body.data.totals.totalMinor).toBe(4005);
    expect(dbMocks.promoUsageCount).toHaveBeenCalledWith({
      where: {
        promoCodeId: "99999999-9999-4999-8999-999999999999",
        userId: "11111111-1111-4111-8111-111111111111",
      },
    });
  });

  it("itemizes active CGST and SGST rules", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValue([menuItem()]);
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      {
        id: "11111111-1111-4111-8111-111111111111",
        market: "IN",
        code: "CGST",
        name: "CGST 2.5%",
        kind: "tax",
        calculationType: "percentage",
        rateBps: 250,
        amountMinor: null,
        currencyCode: "INR",
        appliesTo: "items_after_discount",
        isTaxable: false,
        isCustomerOptional: false,
        isActive: true,
        effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
        effectiveTo: null,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        market: "IN",
        code: "SGST",
        name: "SGST 2.5%",
        kind: "tax",
        calculationType: "percentage",
        rateBps: 250,
        amountMinor: null,
        currencyCode: "INR",
        appliesTo: "items_after_discount",
        isTaxable: false,
        isCustomerOptional: false,
        isActive: true,
        effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
        effectiveTo: null,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/checkout/quote")
      .set("x-dk-market", "IN")
      .send(quoteBody());

    expect(response.status).toBe(200);
    expect(response.body.data.totals.taxMinor).toBe(54);
    expect(response.body.data.totals.totalMinor).toBe(4134);
    expect(response.body.data.adjustments).toEqual([
      expect.objectContaining({
        code: "CGST",
        amountMinor: 27,
        taxableAmountMinor: 1080,
      }),
      expect.objectContaining({
        code: "SGST",
        amountMinor: 27,
        taxableAmountMinor: 1080,
      }),
    ]);
  });
});
