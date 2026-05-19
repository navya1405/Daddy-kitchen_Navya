import request from "supertest";
import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  outletFindFirst: vi.fn(),
  outletFindMany: vi.fn(),
  menuItemFindMany: vi.fn(),
  pricingRuleFindMany: vi.fn(),
  orderIdempotencyKeyFindUnique: vi.fn(),
  orderIdempotencyKeyCreate: vi.fn(),
  orderIdempotencyKeyDeleteMany: vi.fn(),
  orderIdempotencyKeyUpdate: vi.fn(),
  orderCreate: vi.fn(),
  orderFindFirst: vi.fn(),
  transaction: vi.fn(async (callback: (tx: unknown) => unknown) => callback(mockPrisma)),
}));

const mockPrisma = vi.hoisted(() => ({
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
  orderIdempotencyKey: {
    findUnique: dbMocks.orderIdempotencyKeyFindUnique,
    create: dbMocks.orderIdempotencyKeyCreate,
    deleteMany: dbMocks.orderIdempotencyKeyDeleteMany,
    update: dbMocks.orderIdempotencyKeyUpdate,
  },
  order: {
    create: dbMocks.orderCreate,
    findFirst: dbMocks.orderFindFirst,
  },
  $transaction: dbMocks.transaction,
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (
    _context: unknown,
    callback: () => unknown,
  ) => callback(),
  runWithPrismaUser: (
    _userId: string | null | undefined,
    callback: () => unknown,
  ) => callback(),
  prisma: mockPrisma,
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
const orderId = "99999999-9999-4999-8999-999999999999";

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
    operatingHours: null,
    deliveryZones: [
      {
        id: zoneId,
        type: "radius",
        code: "CORE",
        name: "Core Radius",
        radiusKm: decimal(5),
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
        type: "radius",
        radiusKm: decimal(5),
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

function menuItemSnapshot(priceMinor = 540) {
  return {
    ...menuItem(priceMinor),
    sku: "P65",
    brand: { id: "66666666-6666-4666-8666-666666666666", name: "Daddy's Kitchen" },
    kitchen: { id: "55555555-5555-4555-8555-555555555555", name: "Hot Kitchen" },
  };
}

function orderBody(overrides: Record<string, unknown> = {}) {
  return {
    outletCode: "VIZAG-01",
    fulfillmentType: "delivery",
    paymentMethod: "cod",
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
    items: [{ menuItemId: itemId, quantity: 2, note: "Extra spicy" }],
    ...overrides,
  };
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}

function orderRequestHash(body: unknown) {
  return createHash("sha256")
    .update(stableStringify({ market: "IN", body }))
    .digest("hex");
}

function persistedOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: orderId,
    publicId: "ord_public_123",
    userId: null,
    isGuest: true,
    market: "IN",
    status: "placed",
    fulfillmentType: "delivery",
    currencyCode: "INR",
    customerName: "Guest Customer",
    customerEmail: "guest@example.com",
    customerPhone: "+919999999999",
    customerNote: null,
    addressLine1: "10 Beach Road",
    addressLine2: null,
    city: "Visakhapatnam",
    postalCode: "530001",
    deliveryInstructions: "Ring the bell",
    subtotalMinor: 1080,
    deliveryFeeMinor: 3000,
    taxMinor: 0,
    feeMinor: 0,
    discountMinor: 0,
    donationMinor: 0,
    totalMinor: 4080,
    paidMinor: 0,
    balanceDueMinor: 4080,
    placedAt: new Date("2026-05-14T12:00:00.000Z"),
    outlet: {
      id: outletId,
      code: "VIZAG-01",
      name: "Vizag Outlet",
      city: "Visakhapatnam",
    },
    items: [
      {
        id: "item-1",
        menuItemId: itemId,
        brandName: "Daddy's Kitchen",
        categoryName: "Street Bites",
        itemName: "Paneer 65 Skewers",
        quantity: 2,
        unitPriceMinor: 540,
        lineTotalMinor: 1080,
        note: "Extra spicy",
        kitchenId: "55555555-5555-4555-8555-555555555555",
      },
    ],
    adjustments: [],
    payments: [
      {
        gateway: "cod",
        status: "pending",
        amountMinor: 4080,
        createdAt: new Date("2026-05-14T12:00:01.000Z"),
      },
    ],
    ...overrides,
  };
}

function persistedOrderWithEvents(overrides: Record<string, unknown> = {}) {
  return {
    ...persistedOrder(overrides),
    statusLogs: [
      {
        id: "log-1",
        status: "placed",
        note: "Guest order placed.",
        createdAt: new Date("2026-05-14T12:00:00.000Z"),
      },
    ],
  };
}

function asCookieHeader(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

describe("public guest order creation route", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);
    Object.values(dbMocks).forEach((mock) => mock.mockReset());
    dbMocks.transaction.mockImplementation(async (callback) => callback(mockPrisma));
    dbMocks.orderIdempotencyKeyFindUnique.mockResolvedValue(null);
    dbMocks.orderIdempotencyKeyCreate.mockResolvedValue({ id: "idem-1" });
    dbMocks.orderIdempotencyKeyUpdate.mockResolvedValue({ id: "idem-1" });
    dbMocks.orderCreate.mockResolvedValue({ id: orderId, publicId: "ord_public_123" });
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
  });

  it("creates a guest delivery order, payment, status log, and tracking cookie", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-1")
      .send(orderBody());

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({
      publicId: "ord_public_123",
      status: "placed",
      currencyCode: "INR",
      fulfillmentType: "delivery",
      totals: {
        subtotalMinor: 1080,
        deliveryFeeMinor: 3000,
        taxMinor: 0,
        feeMinor: 0,
        discountMinor: 0,
        donationMinor: 0,
        totalMinor: 4080,
        minimumOrderMinor: 500,
        minimumOrderMet: true,
      },
      payment: {
        method: "cod",
        status: "pending",
        amountMinor: 4080,
        paidMinor: 0,
        balanceDueMinor: 4080,
      },
      trackingUrl: "/orders/ord_public_123",
    });
    expect(response.headers["set-cookie"]?.[0]).toContain(
      "dk_order_tracking_ord_public_123=",
    );
    expect(dbMocks.orderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          isGuest: true,
          userId: null,
          deliveryZoneId: zoneId,
          balanceDueMinor: 4080,
          feeMinor: 0,
          donationMinor: 0,
          adjustments: { create: [] },
          items: expect.objectContaining({
            create: [
              expect.objectContaining({
                itemName: "Paneer 65 Skewers",
                brandName: "Daddy's Kitchen",
                note: "Extra spicy",
              }),
            ],
          }),
          statusLogs: { create: expect.objectContaining({ status: "placed" }) },
          payments: {
            create: expect.objectContaining({
              gateway: "cod",
              status: "pending",
              amountMinor: 4080,
            }),
          },
        }),
        select: { id: true, publicId: true },
      }),
    );
  });

  it("replays an existing idempotent response", async () => {
    const body = orderBody();

    dbMocks.orderIdempotencyKeyFindUnique.mockResolvedValue({
      requestHash: orderRequestHash(body),
      expiresAt: new Date(Date.now() + 60_000),
      responseJson: {
        publicId: "ord_public_123",
        status: "placed",
        currencyCode: "INR",
        fulfillmentType: "delivery",
        totals: {
          subtotalMinor: 1080,
          deliveryFeeMinor: 3000,
          taxMinor: 0,
          feeMinor: 0,
          discountMinor: 0,
          donationMinor: 0,
          totalMinor: 4080,
          minimumOrderMinor: 500,
          minimumOrderMet: true,
        },
        payment: {
          method: "cod",
          status: "pending",
          amountMinor: 4080,
          paidMinor: 0,
          balanceDueMinor: 4080,
        },
        trackingUrl: "/orders/ord_public_123",
      },
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-1")
      .send(body);

    expect(response.status).toBe(201);
    expect(response.body.data.publicId).toBe("ord_public_123");
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
  });

  it("rejects a reused Idempotency-Key with a different request", async () => {
    const body = orderBody();

    dbMocks.orderIdempotencyKeyFindUnique.mockResolvedValue({
      requestHash: orderRequestHash(orderBody({ customerNote: "original" })),
      expiresAt: new Date(Date.now() + 60_000),
      responseJson: null,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-conflict")
      .send(body);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
  });

  it("allows an expired Idempotency-Key to create a new order", async () => {
    dbMocks.orderIdempotencyKeyFindUnique.mockResolvedValue({
      requestHash: "expired-hash",
      expiresAt: new Date(Date.now() - 60_000),
      responseJson: null,
    });
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-expired")
      .send(orderBody());

    expect(response.status).toBe(201);
    expect(dbMocks.orderIdempotencyKeyDeleteMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        market: "IN",
        key: "guest-order-expired",
      }),
    });
    expect(dbMocks.orderCreate).toHaveBeenCalled();
  });

  it("creates a guest pickup order with pay at pickup and no delivery fee", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-pickup")
      .send(
        orderBody({
          fulfillmentType: "pickup",
          paymentMethod: "pay_at_pickup",
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
        }),
      );

    expect(response.status).toBe(201);
    expect(response.body.data.fulfillmentType).toBe("pickup");
    expect(response.body.data.totals.deliveryFeeMinor).toBe(0);
    expect(response.body.data.payment).toEqual(
      expect.objectContaining({
        method: "pay_at_pickup",
        status: "pending",
      }),
    );
    expect(dbMocks.orderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          deliveryZoneId: null,
          deliveryRecipient: null,
          deliveryPhone: null,
          addressLine1: null,
          payments: {
            create: expect.objectContaining({ gateway: "pay_at_pickup" }),
          },
        }),
      }),
    );
  });

  it("uses current database prices when placing the order", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem(600)])
      .mockResolvedValueOnce([menuItemSnapshot(600)]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-2")
      .send(orderBody());

    expect(response.status).toBe(201);
    expect(response.body.data.totals.subtotalMinor).toBe(1200);
    expect(response.body.data.totals.totalMinor).toBe(4200);
    expect(dbMocks.orderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ totalMinor: 4200 }),
      }),
    );
  });

  it("returns 422 and does not create rows when items are unavailable", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValue([]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-3")
      .send(orderBody());

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
  });

  it("requires an Idempotency-Key header", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .send(orderBody());

    expect(response.status).toBe(422);
    expect(response.body.error.message).toBe("Idempotency-Key header is required.");
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
  });

  it("returns customer-safe order details with a valid guest tracking cookie", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const app = createApp();
    const createResponse = await request(app)
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-detail")
      .send(orderBody());

    dbMocks.orderFindFirst.mockResolvedValue(persistedOrder());

    const response = await request(app)
      .get("/api/v1/orders/ord_public_123")
      .set("x-dk-market", "IN")
      .set("Cookie", asCookieHeader(createResponse.headers["set-cookie"]));

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        publicId: "ord_public_123",
        status: "placed",
        customer: {
          name: "Guest Customer",
          email: "guest@example.com",
          phone: "+919999999999",
          note: null,
        },
        totals: expect.objectContaining({ totalMinor: 4080 }),
      }),
    );
    expect(response.body.data.internalNote).toBeUndefined();
    expect(response.body.data.items[0]).toEqual(
      expect.objectContaining({ itemName: "Paneer 65 Skewers" }),
    );
  });

  it("rejects guest order details without a tracking cookie", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(persistedOrder());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/orders/ord_public_123")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("allows signed-in owner access to order details", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue({
      user: { id: "user-1", name: "Owner", email: "owner@example.com" },
      memberships: [],
      accessibleOutlets: [],
      hasAdminAccess: false,
      hasSuperAdminAccess: false,
      isGlobalSuperAdmin: false,
    });
    dbMocks.orderFindFirst.mockResolvedValue(
      persistedOrder({ userId: "user-1", isGuest: false }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/orders/ord_public_123")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data.publicId).toBe("ord_public_123");
  });

  it("returns customer-safe order timeline events with a valid guest cookie", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const app = createApp();
    const createResponse = await request(app)
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-events")
      .send(orderBody());

    dbMocks.orderFindFirst.mockResolvedValue(persistedOrderWithEvents());

    const response = await request(app)
      .get("/api/v1/orders/ord_public_123/events")
      .set("x-dk-market", "IN")
      .set("Cookie", asCookieHeader(createResponse.headers["set-cookie"]));

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      publicId: "ord_public_123",
      events: [
        {
          id: "log-1",
          status: "placed",
          note: "Guest order placed.",
          createdAt: "2026-05-14T12:00:00.000Z",
        },
      ],
    });
  });
});
