import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  outletFindFirst: vi.fn(),
  kitchenFindMany: vi.fn(),
  kitchenFindFirst: vi.fn(),
  categoryFindMany: vi.fn(),
  categoryGroupBy: vi.fn(),
  categoryCount: vi.fn(),
  menuItemFindMany: vi.fn(),
  menuItemFindFirst: vi.fn(),
  menuItemGroupBy: vi.fn(),
  menuItemCount: vi.fn(),
  outletBannerFindFirst: vi.fn(),
  outletBannerFindMany: vi.fn(),
  outletOfferFindMany: vi.fn(),
  preOrderSlotFindMany: vi.fn(),
  preOrderSlotFindFirst: vi.fn(),
  preOrderGroupBy: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaUser: (
    _userId: string | null | undefined,
    callback: () => unknown,
  ) => callback(),
  prisma: {
    outlet: {
      findFirst: dbMocks.outletFindFirst,
    },
    kitchen: {
      findMany: dbMocks.kitchenFindMany,
      findFirst: dbMocks.kitchenFindFirst,
    },
    category: {
      findMany: dbMocks.categoryFindMany,
      groupBy: dbMocks.categoryGroupBy,
      count: dbMocks.categoryCount,
    },
    menuItem: {
      findMany: dbMocks.menuItemFindMany,
      findFirst: dbMocks.menuItemFindFirst,
      groupBy: dbMocks.menuItemGroupBy,
      count: dbMocks.menuItemCount,
    },
    outletBanner: {
      findFirst: dbMocks.outletBannerFindFirst,
      findMany: dbMocks.outletBannerFindMany,
    },
    outletOffer: {
      findMany: dbMocks.outletOfferFindMany,
    },
    preOrderSlot: {
      findMany: dbMocks.preOrderSlotFindMany,
      findFirst: dbMocks.preOrderSlotFindFirst,
    },
    preOrder: {
      groupBy: dbMocks.preOrderGroupBy,
    },
  },
  Prisma: {
    DbNull: Symbol("DbNull"),
    QueryMode: {
      insensitive: "insensitive",
    },
  },
}));

const alwaysOpenSchedule = Object.fromEntries(
  ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((day) => [day, ["00:00-23:59"]]),
);
const alwaysClosedSchedule = Object.fromEntries(
  ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((day) => [day, []]),
);

function cartOutlet(overrides: Record<string, unknown> = {}) {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    code: "VIZAG-01",
    name: "Vizag Outlet",
    market: "IN",
    city: "Visakhapatnam",
    address: "Beach Road",
    postalCode: "530001",
    timezone: "Asia/Kolkata",
    latitude: { toNumber: () => 17.6868 },
    longitude: { toNumber: () => 83.2185 },
    defaultDeliveryRadiusKm: { toNumber: () => 5 },
    operatingHours: alwaysOpenSchedule,
    orderingOverride: null,
    orderingOverrideUntil: null,
    deliveryZones: [],
    ...overrides,
  };
}

describe("public catalog routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);

    dbMocks.outletFindFirst.mockReset();
    dbMocks.kitchenFindMany.mockReset();
    dbMocks.kitchenFindFirst.mockReset();
    dbMocks.categoryFindMany.mockReset();
    dbMocks.categoryGroupBy.mockReset();
    dbMocks.categoryCount.mockReset();
    dbMocks.menuItemFindMany.mockReset();
    dbMocks.menuItemFindFirst.mockReset();
    dbMocks.menuItemGroupBy.mockReset();
    dbMocks.menuItemCount.mockReset();
    dbMocks.outletBannerFindFirst.mockReset();
    dbMocks.outletBannerFindFirst.mockResolvedValue(null);
    dbMocks.outletBannerFindMany.mockReset();
    dbMocks.outletBannerFindMany.mockResolvedValue([]);
    dbMocks.outletOfferFindMany.mockReset();
    dbMocks.outletOfferFindMany.mockResolvedValue([]);
    dbMocks.preOrderSlotFindMany.mockReset();
    dbMocks.preOrderSlotFindFirst.mockReset();
    dbMocks.preOrderGroupBy.mockReset();
    dbMocks.preOrderGroupBy.mockResolvedValue([]);
  });

  it("returns a single public menu item by kitchen id", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
    });
    dbMocks.menuItemFindFirst.mockResolvedValue({
      id: "77777777-7777-4777-8777-777777777777",
      kitchenId: "44444444-4444-4444-8444-444444444444",
      brandId: "55555555-5555-4555-8555-555555555555",
      categoryId: "66666666-6666-4666-8666-666666666666",
      name: "Paneer 65 Skewers",
      slug: "paneer-65-skewers",
      description: "Fiery paneer skewers",
      imageUrl: "https://example.com/paneer-65.jpg",
      priceMinor: 540,
      currencyCode: "INR",
      foodType: "veg",
      allergens: ["milk"],
      dietaryTags: ["spicy"],
      isAvailable: true,
      isDeliveryAvailable: true,
      isPickupAvailable: false,
      isWalkInAvailable: true,
      isPreOrderOnly: false,
      preOrderMode: null,
      availableFromDate: null,
      availableToDate: null,
      sortOrder: 2,
      preOrderSlotItems: [],
      category: {
        name: "Street Bites",
      },
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        "/api/v1/catalog/outlets/VIZAG-01/kitchens/44444444-4444-4444-8444-444444444444/menu-items/paneer-65-skewers",
      )
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.menuItemFindFirst).toHaveBeenCalledWith({
      where: {
        slug: "paneer-65-skewers",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        kitchen: {
          id: "44444444-4444-4444-8444-444444444444",
          outletId: "33333333-3333-4333-8333-333333333333",
          isActive: true,
          status: { in: ["open", "pre_order_only"] },
          outlet: {
            market: "IN",
            isActive: true,
          },
        },
        category: { isActive: true },
        isActive: true,
      },
      include: {
        category: true,
        preOrderSlotItems: {
          where: {
            isActive: true,
            slot: {
              outletId: "33333333-3333-4333-8333-333333333333",
              isActive: true,
              fulfillmentDate: undefined,
            },
          },
          include: { slot: true },
          orderBy: [{ createdAt: "asc" }],
        },
      },
    });
    expect(response.body).toEqual({
      data: {
        id: "77777777-7777-4777-8777-777777777777",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        brandId: "55555555-5555-4555-8555-555555555555",
        categoryId: "66666666-6666-4666-8666-666666666666",
        categoryName: "Street Bites",
        name: "Paneer 65 Skewers",
        slug: "paneer-65-skewers",
        description: "Fiery paneer skewers",
        imageUrl: "https://example.com/paneer-65.jpg",
        priceMinor: 540,
        currencyCode: "INR",
        foodType: "veg",
        allergens: ["milk"],
        dietaryTags: ["spicy"],
        isAvailable: true,
        isDeliveryAvailable: true,
        isPickupAvailable: false,
        isWalkInAvailable: true,
        isPreOrderOnly: false,
        preOrderMode: null,
        availableFromDate: null,
        availableToDate: null,
        sortOrder: 2,
      },
    });
  });

  it("returns 422 for invalid outlet codes before touching the database", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        "/api/v1/catalog/outlets/VIZAG-01-WITH-A-CODE-THAT-IS-FAR-TOO-LONG/home",
      )
      .query({ orderTiming: "instant", fulfillmentType: "delivery" });

    expect(response.status).toBe(422);
    expect(dbMocks.outletFindFirst).not.toHaveBeenCalled();
  });

  it("returns a composed catalog home payload for one outlet", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
      code: "VIZAG-01",
      name: "Vizag Outlet",
      market: "IN",
      city: "Visakhapatnam",
      address: "Beach Road",
      postalCode: "530001",
      timezone: "Asia/Kolkata",
      latitude: { toNumber: () => 17.6868 },
      longitude: { toNumber: () => 83.2185 },
      defaultDeliveryRadiusKm: { toNumber: () => 5 },
      operatingHours: alwaysOpenSchedule,
      orderingOverride: null,
      orderingOverrideUntil: null,
      deliveryZones: [],
    });
    dbMocks.kitchenFindMany.mockResolvedValue([
      {
        id: "44444444-4444-4444-8444-444444444444",
        outletId: "33333333-3333-4333-8333-333333333333",
        brandId: "55555555-5555-4555-8555-555555555555",
        name: "Bites Kitchen",
        slug: "bites-kitchen",
        status: "open",
        sortOrder: 1,
        acceptsPreOrders: true,
        brand: {
          code: "bites",
          name: "Bites Kitchen",
        },
      },
    ]);
    dbMocks.categoryFindMany.mockResolvedValue([
      {
        id: "66666666-6666-4666-8666-666666666666",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        brandId: "55555555-5555-4555-8555-555555555555",
        name: "Street Bites",
        slug: "street-bites",
        description: "Street food favourites",
        sortOrder: 0,
        menuItems: [{ imageUrl: "https://example.com/paneer-65.jpg" }],
      },
    ]);
    dbMocks.menuItemFindMany.mockResolvedValue([
      {
        id: "77777777-7777-4777-8777-777777777777",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        brandId: "55555555-5555-4555-8555-555555555555",
        categoryId: "66666666-6666-4666-8666-666666666666",
        name: "Paneer 65 Skewers",
        slug: "paneer-65-skewers",
        description: "Fiery paneer skewers",
        imageUrl: "https://example.com/paneer-65.jpg",
        priceMinor: 540,
        currencyCode: "INR",
        foodType: "veg",
        allergens: ["milk"],
        dietaryTags: ["spicy"],
        isDeliveryAvailable: true,
        isPickupAvailable: false,
        isWalkInAvailable: true,
        isPreOrderOnly: false,
        preOrderMode: null,
        availableFromDate: null,
        availableToDate: null,
        sortOrder: 2,
        category: {
          id: "66666666-6666-4666-8666-666666666666",
          kitchenId: "44444444-4444-4444-8444-444444444444",
          brandId: "55555555-5555-4555-8555-555555555555",
          name: "Street Bites",
          slug: "street-bites",
          description: "Street food favourites",
          sortOrder: 0,
        },
        preOrderSlotItems: [],
      },
    ]);
    dbMocks.menuItemGroupBy.mockResolvedValue([
      {
        kitchenId: "44444444-4444-4444-8444-444444444444",
        _count: { _all: 6 },
      },
    ]);
    dbMocks.categoryGroupBy.mockResolvedValue([
      {
        kitchenId: "44444444-4444-4444-8444-444444444444",
        _count: { _all: 2 },
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/catalog/outlets/VIZAG-01/home")
      .query({ orderTiming: "instant", fulfillmentType: "delivery" })
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        outlet: {
          id: "33333333-3333-4333-8333-333333333333",
          code: "VIZAG-01",
          name: "Vizag Outlet",
          market: "IN",
          city: "Visakhapatnam",
          address: "Beach Road",
          postalCode: "530001",
          timezone: "Asia/Kolkata",
          latitude: 17.6868,
          longitude: 83.2185,
          defaultDeliveryRadiusKm: 5,
          operatingHours: alwaysOpenSchedule,
          paymentSettings: {
            online: { enabled: true, guestsEnabled: true },
            cod: { enabled: false, guestsEnabled: false },
            payAtPickup: { enabled: false, guestsEnabled: false },
          },
          deliveryZones: [],
        },
        kitchens: [
          {
            id: "44444444-4444-4444-8444-444444444444",
            outletId: "33333333-3333-4333-8333-333333333333",
            brandId: "55555555-5555-4555-8555-555555555555",
            brandCode: "bites",
            brandName: "Bites Kitchen",
            name: "Bites Kitchen",
            slug: "bites-kitchen",
            status: "open",
            sortOrder: 1,
            acceptsPreOrders: true,
            menuItemCount: 6,
            categoryCount: 2,
          },
        ],
        featuredItems: [
          {
            id: "77777777-7777-4777-8777-777777777777",
            kitchenId: "44444444-4444-4444-8444-444444444444",
            brandId: "55555555-5555-4555-8555-555555555555",
            categoryId: "66666666-6666-4666-8666-666666666666",
            categoryName: "Street Bites",
            name: "Paneer 65 Skewers",
            slug: "paneer-65-skewers",
            description: "Fiery paneer skewers",
            imageUrl: "https://example.com/paneer-65.jpg",
            priceMinor: 540,
            currencyCode: "INR",
            foodType: "veg",
            allergens: ["milk"],
            dietaryTags: ["spicy"],
            isDeliveryAvailable: true,
            isPickupAvailable: false,
            isWalkInAvailable: true,
            isPreOrderOnly: false,
            preOrderMode: null,
            availableFromDate: null,
            availableToDate: null,
            sortOrder: 2,
          },
        ],
        categories: [
          {
            id: "66666666-6666-4666-8666-666666666666",
            name: "Street Bites",
            slug: "street-bites",
            kitchenId: "44444444-4444-4444-8444-444444444444",
            kitchenSlug: "bites-kitchen",
            imageUrl: "https://example.com/paneer-65.jpg",
          },
        ],
        banners: [],
        offers: [],
      },
    });
  });

  it("does not expose old list APIs used by full outlet menu fetches", async () => {
    const { createApp } = await import("@/app.js");
    const app = createApp();

    const responses = await Promise.all([
      request(app).get("/api/v1/catalog/outlets/VIZAG-01/kitchens"),
      request(app).get("/api/v1/catalog/outlets/VIZAG-01/categories"),
      request(app).get(
        "/api/v1/catalog/outlets/VIZAG-01/kitchens/44444444-4444-4444-8444-444444444444/categories",
      ),
      request(app).get("/api/v1/catalog/outlets/VIZAG-01/menu-items"),
    ]);

    expect(responses.map((response) => response.status)).toEqual([
      404, 404, 404, 404,
    ]);
    expect(dbMocks.outletFindFirst).not.toHaveBeenCalled();
    expect(dbMocks.kitchenFindMany).not.toHaveBeenCalled();
    expect(dbMocks.categoryFindMany).not.toHaveBeenCalled();
    expect(dbMocks.menuItemFindMany).not.toHaveBeenCalled();
  });

  it("returns 422 when instant catalog omits fulfillment type", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/catalog/outlets/VIZAG-01/home")
      .query({ orderTiming: "instant" });

    expect(response.status).toBe(422);
    expect(dbMocks.outletFindFirst).not.toHaveBeenCalled();
  });

  it("returns 404 when a public outlet does not exist", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/catalog/outlets/VIZAG-01/home")
      .query({ orderTiming: "instant", fulfillmentType: "delivery" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Outlet not found.",
      },
    });
  });

  it("returns 404 when a public menu item does not exist", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
    });
    dbMocks.menuItemFindFirst.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        "/api/v1/catalog/outlets/VIZAG-01/kitchens/44444444-4444-4444-8444-444444444444/menu-items/missing",
      )
      .set("x-dk-market", "IN");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Menu item not found for this kitchen.",
      },
    });
  });

  it("validates and re-prices a cart against live outlet data", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
      code: "VIZAG-01",
      name: "Vizag Outlet",
      market: "IN",
      city: "Visakhapatnam",
      address: "Beach Road",
      postalCode: "530001",
      timezone: "Asia/Kolkata",
      latitude: { toNumber: () => 17.6868 },
      longitude: { toNumber: () => 83.2185 },
      defaultDeliveryRadiusKm: { toNumber: () => 5 },
      operatingHours: alwaysOpenSchedule,
      orderingOverride: null,
      orderingOverrideUntil: null,
      deliveryZones: [
        {
          id: "44444444-4444-4444-8444-444444444444",
          type: "radius",
          code: "CORE",
          name: "Core Radius",
          radiusKm: { toNumber: () => 5 },
          polygon: null,
          feeMinor: 3000,
          minimumOrderMinor: 500,
          estimatedMinutes: 35,
          sortOrder: 0,
          isDefault: true,
        },
      ],
    });
    dbMocks.menuItemFindMany.mockResolvedValue([
      {
        id: "77777777-7777-4777-8777-777777777777",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        brandId: "55555555-5555-4555-8555-555555555555",
        categoryId: "66666666-6666-4666-8666-666666666666",
        name: "Paneer 65 Skewers",
        slug: "paneer-65-skewers",
        description: "Fiery paneer skewers",
        imageUrl: "https://example.com/paneer-65.jpg",
        priceMinor: 540,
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
          id: "66666666-6666-4666-8666-666666666666",
          kitchenId: "44444444-4444-4444-8444-444444444444",
          brandId: "55555555-5555-4555-8555-555555555555",
          name: "Street Bites",
          slug: "street-bites",
          description: "Street food favourites",
          sortOrder: 0,
        },
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/catalog/outlets/VIZAG-01/cart/validate")
      .set("x-dk-market", "IN")
      .send({
        orderTiming: "instant",
        fulfillmentType: "delivery",
        items: [
          {
            menuItemId: "77777777-7777-4777-8777-777777777777",
            quantity: 2,
          },
          {
            menuItemId: "99999999-9999-4999-8999-999999999999",
            quantity: 1,
          },
        ],
      });

    expect(response.status).toBe(200);
    expect(dbMocks.menuItemFindMany).toHaveBeenCalledWith({
      where: {
        id: {
          in: [
            "77777777-7777-4777-8777-777777777777",
            "99999999-9999-4999-8999-999999999999",
          ],
        },
        kitchen: {
          outletId: "33333333-3333-4333-8333-333333333333",
          isActive: true,
          status: "open",
          acceptsInstant: true,
          isAcceptingOrders: true,
          outlet: {
            market: "IN",
            isActive: true,
          },
        },
        category: { isActive: true },
        isActive: true,
        isAvailable: true,
        isDeliveryAvailable: true,
        AND: [{ isPreOrderOnly: false }],
      },
      include: { category: true },
    });
    expect(response.body).toEqual({
      data: {
        availability: expect.objectContaining({
          open: true,
          instantOrderingOpen: true,
          preorderOrderingOpen: true,
          reason: "open",
          source: "schedule",
          timezone: "Asia/Kolkata",
        }),
        outlet: {
          id: "33333333-3333-4333-8333-333333333333",
          code: "VIZAG-01",
          name: "Vizag Outlet",
          paymentSettings: {
            online: { enabled: true, guestsEnabled: true },
            cod: { enabled: false, guestsEnabled: false },
            payAtPickup: { enabled: false, guestsEnabled: false },
          },
        },
        currencyCode: "INR",
        lines: [
          {
            menuItemId: "77777777-7777-4777-8777-777777777777",
            kitchenId: "44444444-4444-4444-8444-444444444444",
            brandId: "55555555-5555-4555-8555-555555555555",
            name: "Paneer 65 Skewers",
            quantity: 2,
            unitPriceMinor: 540,
            lineTotalMinor: 1080,
            currencyCode: "INR",
            available: true,
            issues: [],
          },
        ],
        unavailableItems: [
          {
            menuItemId: "99999999-9999-4999-8999-999999999999",
            reason:
              "Item is no longer available for this outlet or fulfillment type.",
          },
        ],
        subtotalMinor: 1080,
        minimumOrderMinor: 500,
        minimumOrderMet: true,
      },
    });
  });

  it("validates preorder carts against the selected slot item and mode", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
      code: "VIZAG-01",
      name: "Vizag Outlet",
      market: "IN",
      city: "Visakhapatnam",
      address: "Beach Road",
      postalCode: "530001",
      timezone: "Asia/Kolkata",
      latitude: { toNumber: () => 17.6868 },
      longitude: { toNumber: () => 83.2185 },
      defaultDeliveryRadiusKm: { toNumber: () => 5 },
      operatingHours: alwaysClosedSchedule,
      orderingOverride: null,
      orderingOverrideUntil: null,
      deliveryZones: [],
    });
    dbMocks.preOrderSlotFindFirst.mockResolvedValue({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      orderCutoffAt: new Date("2099-01-04T18:00:00.000Z"),
      advanceCapacity: 2,
      payLaterCapacity: 3,
    });
    dbMocks.menuItemFindMany.mockResolvedValue([
      {
        id: "77777777-7777-4777-8777-777777777777",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        brandId: "55555555-5555-4555-8555-555555555555",
        categoryId: "66666666-6666-4666-8666-666666666666",
        name: "Celebration Biryani Tray",
        slug: "celebration-biryani-tray",
        description: "Preorder tray",
        imageUrl: "https://example.com/tray.jpg",
        priceMinor: 2500,
        currencyCode: "INR",
        foodType: "non_veg",
        allergens: [],
        dietaryTags: [],
        isDeliveryAvailable: true,
        isPickupAvailable: true,
        isWalkInAvailable: false,
        isPreOrderOnly: true,
        preOrderMode: "both",
        availableFromDate: null,
        availableToDate: null,
        sortOrder: 2,
        category: {
          id: "66666666-6666-4666-8666-666666666666",
          kitchenId: "44444444-4444-4444-8444-444444444444",
          brandId: "55555555-5555-4555-8555-555555555555",
          name: "Preorder",
          slug: "preorder",
          description: null,
          sortOrder: 0,
        },
        preOrderSlotItems: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            slotId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            menuItemId: "77777777-7777-4777-8777-777777777777",
            mode: "both",
            depositType: "fixed_amount",
            depositValueMinor: 500,
            depositBasisPoints: null,
            isActive: true,
            createdAt: new Date("2098-01-01T00:00:00.000Z"),
            updatedAt: new Date("2098-01-01T00:00:00.000Z"),
            slot: {
              id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
              code: "EVENING",
              name: "Evening",
              fulfillmentDate: new Date("2099-01-05T00:00:00.000Z"),
              orderCutoffAt: new Date("2099-01-04T18:00:00.000Z"),
              amendmentCutoffAt: null,
            },
          },
        ],
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/catalog/outlets/VIZAG-01/cart/validate")
      .set("x-dk-market", "IN")
      .send({
        orderTiming: "pre_order",
        date: "2099-01-05",
        slot: "EVENING",
        preOrderMode: "advance",
        items: [
          {
            menuItemId: "77777777-7777-4777-8777-777777777777",
            preOrderSlotItemId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            quantity: 1,
          },
        ],
      });

    expect(response.status).toBe(200);
    expect(dbMocks.preOrderGroupBy).toHaveBeenCalledWith({
      by: ["slotId", "mode"],
      where: {
        slotId: { in: ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"] },
        cancelledAt: null,
        order: { cancelledAt: null },
      },
      _count: { _all: true },
    });
    expect(response.body.data.lines).toEqual([
      expect.objectContaining({
        menuItemId: "77777777-7777-4777-8777-777777777777",
        preOrderSlotItemId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        lineTotalMinor: 2500,
      }),
    ]);
    expect(response.body.data.unavailableItems).toEqual([]);
    expect(response.body.data.availability).toEqual(
      expect.objectContaining({
        open: false,
        instantOrderingOpen: false,
        preorderOrderingOpen: true,
        reason: "scheduled_closed",
        source: "schedule",
      }),
    );
  });

  it("marks preorder carts unavailable when selected mode capacity is full", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
      code: "VIZAG-01",
      name: "Vizag Outlet",
      market: "IN",
      city: "Visakhapatnam",
      address: "Beach Road",
      postalCode: "530001",
      timezone: "Asia/Kolkata",
      latitude: { toNumber: () => 17.6868 },
      longitude: { toNumber: () => 83.2185 },
      defaultDeliveryRadiusKm: { toNumber: () => 5 },
      operatingHours: alwaysOpenSchedule,
      orderingOverride: null,
      orderingOverrideUntil: null,
      deliveryZones: [],
    });
    dbMocks.preOrderSlotFindFirst.mockResolvedValue({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      orderCutoffAt: new Date("2099-01-04T18:00:00.000Z"),
      advanceCapacity: 1,
      payLaterCapacity: 5,
    });
    dbMocks.preOrderGroupBy.mockResolvedValue([
      {
        slotId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        mode: "advance",
        _count: { _all: 1 },
      },
    ]);
    dbMocks.menuItemFindMany.mockResolvedValue([
      {
        id: "77777777-7777-4777-8777-777777777777",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        brandId: "55555555-5555-4555-8555-555555555555",
        categoryId: "66666666-6666-4666-8666-666666666666",
        name: "Celebration Biryani Tray",
        slug: "celebration-biryani-tray",
        description: "Preorder tray",
        imageUrl: "https://example.com/tray.jpg",
        priceMinor: 2500,
        currencyCode: "INR",
        foodType: "non_veg",
        allergens: [],
        dietaryTags: [],
        isDeliveryAvailable: true,
        isPickupAvailable: true,
        isWalkInAvailable: false,
        isPreOrderOnly: true,
        preOrderMode: "both",
        availableFromDate: null,
        availableToDate: null,
        sortOrder: 2,
        category: {
          id: "66666666-6666-4666-8666-666666666666",
          kitchenId: "44444444-4444-4444-8444-444444444444",
          brandId: "55555555-5555-4555-8555-555555555555",
          name: "Preorder",
          slug: "preorder",
          description: null,
          sortOrder: 0,
        },
        preOrderSlotItems: [
          {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            slotId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            menuItemId: "77777777-7777-4777-8777-777777777777",
            mode: "advance",
            depositType: null,
            depositValueMinor: null,
            depositBasisPoints: null,
            isActive: true,
            createdAt: new Date("2098-01-01T00:00:00.000Z"),
            updatedAt: new Date("2098-01-01T00:00:00.000Z"),
            slot: {
              id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
              code: "EVENING",
              name: "Evening",
              fulfillmentDate: new Date("2099-01-05T00:00:00.000Z"),
              orderCutoffAt: new Date("2099-01-04T18:00:00.000Z"),
              amendmentCutoffAt: null,
            },
          },
        ],
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/catalog/outlets/VIZAG-01/cart/validate")
      .set("x-dk-market", "IN")
      .send({
        orderTiming: "pre_order",
        date: "2099-01-05",
        slot: "EVENING",
        preOrderMode: "advance",
        items: [
          {
            menuItemId: "77777777-7777-4777-8777-777777777777",
            preOrderSlotItemId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            quantity: 1,
          },
        ],
      });

    expect(response.status).toBe(200);
    expect(response.body.data.lines).toEqual([]);
    expect(response.body.data.unavailableItems).toEqual([
      {
        menuItemId: "77777777-7777-4777-8777-777777777777",
        reason: "Selected preorder slot is fully booked.",
      },
    ]);
  });

  it("returns zero minimum order for pickup carts", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
      code: "VIZAG-01",
      name: "Vizag Outlet",
      market: "IN",
      city: "Visakhapatnam",
      address: "Beach Road",
      postalCode: "530001",
      timezone: "Asia/Kolkata",
      latitude: { toNumber: () => 17.6868 },
      longitude: { toNumber: () => 83.2185 },
      defaultDeliveryRadiusKm: { toNumber: () => 5 },
      operatingHours: alwaysOpenSchedule,
      orderingOverride: null,
      orderingOverrideUntil: null,
      deliveryZones: [
        {
          id: "44444444-4444-4444-8444-444444444444",
          type: "radius",
          code: "CORE",
          name: "Core Radius",
          radiusKm: { toNumber: () => 5 },
          polygon: null,
          feeMinor: 3000,
          minimumOrderMinor: 1500,
          estimatedMinutes: 35,
          sortOrder: 0,
          isDefault: true,
        },
      ],
    });
    dbMocks.menuItemFindMany.mockResolvedValue([]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/catalog/outlets/VIZAG-01/cart/validate")
      .set("x-dk-market", "IN")
      .send({
        orderTiming: "instant",
        fulfillmentType: "pickup",
        items: [],
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        availability: expect.objectContaining({
          open: true,
          instantOrderingOpen: true,
          preorderOrderingOpen: true,
          reason: "open",
          source: "schedule",
          timezone: "Asia/Kolkata",
        }),
        outlet: {
          id: "33333333-3333-4333-8333-333333333333",
          code: "VIZAG-01",
          name: "Vizag Outlet",
          paymentSettings: {
            online: { enabled: true, guestsEnabled: true },
            cod: { enabled: false, guestsEnabled: false },
            payAtPickup: { enabled: false, guestsEnabled: false },
          },
        },
        currencyCode: "INR",
        lines: [],
        unavailableItems: [],
        subtotalMinor: 0,
        minimumOrderMinor: 0,
        minimumOrderMet: true,
      },
    });
  });

  it("blocks an instant cart during a scheduled closure", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(
      cartOutlet({ operatingHours: alwaysClosedSchedule }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/catalog/outlets/VIZAG-01/cart/validate")
      .set("x-dk-market", "IN")
      .send({
        orderTiming: "instant",
        fulfillmentType: "pickup",
        items: [{ menuItemId: "77777777-7777-4777-8777-777777777777", quantity: 1 }],
      });

    expect(response.status).toBe(200);
    expect(response.body.data.availability).toEqual(
      expect.objectContaining({ reason: "scheduled_closed", instantOrderingOpen: false }),
    );
    expect(response.body.data.unavailableItems).toEqual([
      {
        menuItemId: "77777777-7777-4777-8777-777777777777",
        reason: "The outlet is currently closed for instant orders.",
      },
    ]);
    expect(dbMocks.menuItemFindMany).not.toHaveBeenCalled();
  });

  it("blocks instant and preorder carts during a manual closure", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(
      cartOutlet({ orderingOverride: "closed" }),
    );
    dbMocks.preOrderSlotFindFirst.mockResolvedValue({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      orderCutoffAt: new Date("2099-01-04T18:00:00.000Z"),
      advanceCapacity: 2,
      payLaterCapacity: 2,
    });

    const { createApp } = await import("@/app.js");
    const app = createApp();
    const item = { menuItemId: "77777777-7777-4777-8777-777777777777", quantity: 1 };
    const [instant, preorder] = await Promise.all([
      request(app).post("/api/v1/catalog/outlets/VIZAG-01/cart/validate").set("x-dk-market", "IN").send({ orderTiming: "instant", fulfillmentType: "pickup", items: [item] }),
      request(app).post("/api/v1/catalog/outlets/VIZAG-01/cart/validate").set("x-dk-market", "IN").send({ orderTiming: "pre_order", date: "2099-01-05", slot: "EVENING", preOrderMode: "advance", items: [item] }),
    ]);

    expect([instant.status, preorder.status]).toEqual([200, 200]);
    for (const response of [instant, preorder]) {
      expect(response.body.data.availability).toEqual(
        expect.objectContaining({ reason: "manual_closed", instantOrderingOpen: false, preorderOrderingOpen: false }),
      );
      expect(response.body.data.unavailableItems[0].reason).toBe(
        "Ordering is temporarily closed by the outlet.",
      );
    }
  });
});
