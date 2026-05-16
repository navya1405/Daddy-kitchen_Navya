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
  preOrderSlotFindMany: vi.fn(),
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
    },
    preOrderSlot: {
      findMany: dbMocks.preOrderSlotFindMany,
    },
  },
  Prisma: {
    DbNull: Symbol("DbNull"),
    QueryMode: {
      insensitive: "insensitive",
    },
  },
}));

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
    dbMocks.preOrderSlotFindMany.mockReset();
  });

  it("lists public kitchens for an outlet in the requested market", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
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
    dbMocks.menuItemGroupBy.mockResolvedValue([
      { kitchenId: "44444444-4444-4444-8444-444444444444", _count: { _all: 6 } },
    ]);
    dbMocks.categoryGroupBy.mockResolvedValue([
      { kitchenId: "44444444-4444-4444-8444-444444444444", _count: { _all: 2 } },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/catalog/outlets/VIZAG-01/kitchens")
      .query({ orderTiming: "instant", fulfillmentType: "delivery" })
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.outletFindFirst).toHaveBeenCalledWith({
      where: {
        code: "VIZAG-01",
        market: "IN",
        isActive: true,
      },
      select: { id: true },
    });
    expect(dbMocks.kitchenFindMany).toHaveBeenCalledWith({
      where: {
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
      include: { brand: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    expect(response.body).toEqual({
      data: [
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
    });
  });

  it("lists public categories for a public kitchen", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
    });
    dbMocks.kitchenFindFirst.mockResolvedValue({
      id: "44444444-4444-4444-8444-444444444444",
    });
    dbMocks.categoryFindMany.mockResolvedValue([
      {
        id: "66666666-6666-4666-8666-666666666666",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        brandId: "55555555-5555-4555-8555-555555555555",
        name: "Street Bites",
        slug: "street-bites",
        description: "Street food favourites",
        sortOrder: 0,
      },
    ]);
    dbMocks.menuItemGroupBy.mockResolvedValue([
      {
        categoryId: "66666666-6666-4666-8666-666666666666",
        _count: { _all: 4 },
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        "/api/v1/catalog/outlets/VIZAG-01/kitchens/44444444-4444-4444-8444-444444444444/categories",
      )
      .query({ orderTiming: "instant", fulfillmentType: "walk_in" });

    expect(response.status).toBe(200);
    expect(dbMocks.kitchenFindFirst).toHaveBeenCalledWith({
      where: {
        id: "44444444-4444-4444-8444-444444444444",
        outletId: "33333333-3333-4333-8333-333333333333",
        isActive: true,
        status: "open",
        acceptsInstant: true,
        isAcceptingOrders: true,
        outlet: {
          market: "UK",
          isActive: true,
        },
      },
      select: { id: true },
    });
    expect(dbMocks.categoryFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          kitchenId: "44444444-4444-4444-8444-444444444444",
          isActive: true,
        }),
      }),
    );
    expect(response.body).toEqual({
      data: [
        {
          id: "66666666-6666-4666-8666-666666666666",
          kitchenId: "44444444-4444-4444-8444-444444444444",
          brandId: "55555555-5555-4555-8555-555555555555",
          name: "Street Bites",
          slug: "street-bites",
          description: "Street food favourites",
          sortOrder: 0,
          menuItemCount: 4,
        },
      ],
    });
  });

  it("lists public menu items with outlet-scoped filters", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
    });
    dbMocks.kitchenFindFirst.mockResolvedValue({
      id: "44444444-4444-4444-8444-444444444444",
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
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/catalog/outlets/VIZAG-01/menu-items")
      .query({
        kitchenId: "44444444-4444-4444-8444-444444444444",
        categoryId: "66666666-6666-4666-8666-666666666666",
        foodType: "veg",
        dietaryTag: "spicy",
        orderTiming: "instant",
        fulfillmentType: "delivery",
        sort: "price_desc",
        search: "paneer",
      })
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.menuItemFindMany).toHaveBeenCalledWith({
      where: {
        kitchen: {
          id: "44444444-4444-4444-8444-444444444444",
          outletId: "33333333-3333-4333-8333-333333333333",
          outlet: { market: "IN", isActive: true },
          isActive: true,
          status: "open",
          acceptsInstant: true,
          isAcceptingOrders: true,
        },
        category: { isActive: true },
        isActive: true,
        isAvailable: true,
        isDeliveryAvailable: true,
        kitchenId: "44444444-4444-4444-8444-444444444444",
        categoryId: "66666666-6666-4666-8666-666666666666",
        foodType: "veg",
        dietaryTags: { has: "spicy" },
        AND: [
          {
            OR: [
              { name: { contains: "paneer", mode: "insensitive" } },
              {
                description: {
                  contains: "paneer",
                  mode: "insensitive",
                },
              },
            ],
          },
          { isPreOrderOnly: false },
        ],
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
      orderBy: [{ priceMinor: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    });
    expect(response.body).toEqual({
      data: [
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
    });
  });

  it("lists pre-order menu items with date slots", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
    });
    dbMocks.menuItemFindMany.mockResolvedValue([
      {
        id: "88888888-8888-4888-8888-888888888888",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        brandId: "55555555-5555-4555-8555-555555555555",
        categoryId: "66666666-6666-4666-8666-666666666666",
        name: "Weekend Sadya",
        slug: "weekend-sadya",
        description: "Pre-order feast",
        imageUrl: null,
        priceMinor: 1299,
        currencyCode: "INR",
        foodType: "veg",
        allergens: [],
        dietaryTags: ["festival"],
        isDeliveryAvailable: true,
        isPickupAvailable: true,
        isWalkInAvailable: false,
        isPreOrderOnly: true,
        preOrderMode: "both",
        availableFromDate: new Date("2026-05-01T00:00:00.000Z"),
        availableToDate: new Date("2026-05-31T00:00:00.000Z"),
        sortOrder: 1,
        category: {
          name: "Weekend Specials",
        },
        preOrderSlotItems: [
          {
            id: "99999999-9999-4999-8999-999999999999",
            slotId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            mode: "advance",
            depositType: "percentage",
            depositValueMinor: null,
            depositBasisPoints: 2500,
            slot: {
              code: "MAY10",
              name: "May 10 Lunch",
              fulfillmentDate: new Date("2026-05-10T00:00:00.000Z"),
              orderCutoffAt: new Date("2026-05-09T12:00:00.000Z"),
              amendmentCutoffAt: new Date("2026-05-09T18:00:00.000Z"),
            },
          },
        ],
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/catalog/outlets/VIZAG-01/menu-items")
      .query({
        orderTiming: "pre_order",
        date: "2026-05-10",
      })
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.menuItemFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          kitchen: expect.objectContaining({
            acceptsPreOrders: true,
          }),
          AND: expect.arrayContaining([
            expect.objectContaining({
              preOrderSlotItems: expect.objectContaining({
                some: expect.objectContaining({
                  slot: expect.objectContaining({
                    fulfillmentDate: new Date("2026-05-10T00:00:00.000Z"),
                  }),
                }),
              }),
            }),
          ]),
        }),
      }),
    );
    expect(response.body.data[0]).toEqual(
      expect.objectContaining({
        id: "88888888-8888-4888-8888-888888888888",
        name: "Weekend Sadya",
        isPreOrderOnly: true,
        preOrderMode: "both",
        availableFromDate: "2026-05-01",
        availableToDate: "2026-05-31",
        preOrderSlots: [
          {
            id: "99999999-9999-4999-8999-999999999999",
            slotId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            code: "MAY10",
            name: "May 10 Lunch",
            fulfillmentDate: "2026-05-10",
            mode: "advance",
            depositType: "percentage",
            depositValueMinor: null,
            depositBasisPoints: 2500,
            orderCutoffAt: "2026-05-09T12:00:00.000Z",
            amendmentCutoffAt: "2026-05-09T18:00:00.000Z",
          },
        ],
      }),
    );
  });

  it("lists active pre-order slots for an outlet", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-4333-8333-333333333333",
    });
    dbMocks.kitchenFindFirst.mockResolvedValue({
      id: "44444444-4444-4444-8444-444444444444",
    });
    dbMocks.preOrderSlotFindMany.mockResolvedValue([
      {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        outletId: "33333333-3333-4333-8333-333333333333",
        kitchenId: "44444444-4444-4444-8444-444444444444",
        code: "MAY10",
        name: "May 10 Lunch",
        fulfillmentDate: new Date("2026-05-10T00:00:00.000Z"),
        orderCutoffAt: new Date("2026-05-09T12:00:00.000Z"),
        amendmentCutoffAt: null,
        cancellationWindowHours: 24,
        advanceCapacity: 50,
        payLaterCapacity: 20,
        items: [{ id: "99999999-9999-4999-8999-999999999999" }],
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/catalog/outlets/VIZAG-01/pre-order-slots")
      .query({
        kitchenId: "44444444-4444-4444-8444-444444444444",
        date: "2026-05-10",
      })
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.preOrderSlotFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          outletId: "33333333-3333-4333-8333-333333333333",
          kitchenId: "44444444-4444-4444-8444-444444444444",
          fulfillmentDate: new Date("2026-05-10T00:00:00.000Z"),
          isActive: true,
          outlet: { market: "IN", isActive: true },
        }),
      }),
    );
    expect(response.body).toEqual({
      data: [
        {
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          outletId: "33333333-3333-4333-8333-333333333333",
          kitchenId: "44444444-4444-4444-8444-444444444444",
          code: "MAY10",
          name: "May 10 Lunch",
          fulfillmentDate: "2026-05-10",
          orderCutoffAt: "2026-05-09T12:00:00.000Z",
          amendmentCutoffAt: null,
          cancellationWindowHours: 24,
          advanceCapacity: 50,
          payLaterCapacity: 20,
          itemCount: 1,
        },
      ],
    });
  });

  it("returns a single public menu item by kitchen slug", async () => {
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
        isAvailable: true,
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
        "/api/v1/catalog/outlets/VIZAG-01-WITH-A-CODE-THAT-IS-FAR-TOO-LONG/kitchens",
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
      operatingHours: null,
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
      { kitchenId: "44444444-4444-4444-8444-444444444444", _count: { _all: 6 } },
    ]);
    dbMocks.categoryGroupBy.mockResolvedValue([
      { kitchenId: "44444444-4444-4444-8444-444444444444", _count: { _all: 2 } },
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
          operatingHours: null,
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
        banner: null,
      },
    });
  });

  it("returns 422 when instant catalog omits fulfillment type", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/catalog/outlets/VIZAG-01/menu-items")
      .query({ orderTiming: "instant" });

    expect(response.status).toBe(422);
    expect(dbMocks.outletFindFirst).not.toHaveBeenCalled();
  });

  it("returns 404 when a public outlet does not exist", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/catalog/outlets/VIZAG-01/menu-items")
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
      operatingHours: null,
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
        outlet: {
          id: "33333333-3333-4333-8333-333333333333",
          code: "VIZAG-01",
          name: "Vizag Outlet",
        },
        currencyCode: "INR",
        lines: [
          {
            menuItemId: "77777777-7777-4777-8777-777777777777",
            kitchenId: "44444444-4444-4444-8444-444444444444",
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
            reason: "Item is no longer available for this outlet or fulfillment type.",
          },
        ],
        subtotalMinor: 1080,
        minimumOrderMinor: 500,
        minimumOrderMet: true,
      },
    });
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
      operatingHours: null,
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
        outlet: {
          id: "33333333-3333-4333-8333-333333333333",
          code: "VIZAG-01",
          name: "Vizag Outlet",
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
});
