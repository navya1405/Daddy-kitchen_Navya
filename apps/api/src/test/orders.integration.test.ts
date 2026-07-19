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
  preOrderSlotFindFirst: vi.fn(),
  preOrderSlotItemFindMany: vi.fn(),
  preOrderGroupBy: vi.fn(),
  preOrderCount: vi.fn(),
  preOrderUpdate: vi.fn(),
  pricingRuleFindMany: vi.fn(),
  orderIdempotencyKeyFindUnique: vi.fn(),
  orderIdempotencyKeyCreate: vi.fn(),
  orderIdempotencyKeyDeleteMany: vi.fn(),
  orderIdempotencyKeyUpdate: vi.fn(),
  orderCreate: vi.fn(),
  orderFindFirst: vi.fn(),
  orderFindMany: vi.fn(),
  orderUpdate: vi.fn(),
  orderUpdateMany: vi.fn(),
  orderStatusLogCreate: vi.fn(),
  giftCardFindFirst: vi.fn(),
  giftCardUpdateMany: vi.fn(),
  giftCardLedgerCreate: vi.fn(),
  paymentCreate: vi.fn(),
  refundCreate: vi.fn(),
  savedAddressFindFirst: vi.fn(),
  savedAddressCreate: vi.fn(),
  transaction: vi.fn(async (callback: (tx: unknown) => unknown) =>
    callback(mockPrisma),
  ),
}));

const mockPrisma = vi.hoisted(() => ({
  outlet: {
    findFirst: dbMocks.outletFindFirst,
    findMany: dbMocks.outletFindMany,
  },
  menuItem: {
    findMany: dbMocks.menuItemFindMany,
  },
  preOrderSlot: {
    findFirst: dbMocks.preOrderSlotFindFirst,
  },
  preOrderSlotItem: {
    findMany: dbMocks.preOrderSlotItemFindMany,
  },
  preOrder: {
    groupBy: dbMocks.preOrderGroupBy,
    count: dbMocks.preOrderCount,
    update: dbMocks.preOrderUpdate,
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
    findMany: dbMocks.orderFindMany,
    update: dbMocks.orderUpdate,
    updateMany: dbMocks.orderUpdateMany,
  },
  orderStatusLog: { create: dbMocks.orderStatusLogCreate },
  giftCard: {
    findFirst: dbMocks.giftCardFindFirst,
    updateMany: dbMocks.giftCardUpdateMany,
  },
  giftCardLedger: {
    create: dbMocks.giftCardLedgerCreate,
  },
  payment: {
    create: dbMocks.paymentCreate,
  },
  refund: {
    create: dbMocks.refundCreate,
  },
  savedAddress: {
    findFirst: dbMocks.savedAddressFindFirst,
    create: dbMocks.savedAddressCreate,
  },
  $transaction: dbMocks.transaction,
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
  prisma: mockPrisma,
  Prisma: {
    DbNull: Symbol("DbNull"),
    QueryMode: {
      insensitive: "insensitive",
    },
    TransactionIsolationLevel: {
      Serializable: "Serializable",
    },
  },
}));

const outletId = "33333333-3333-4333-8333-333333333333";
const zoneId = "44444444-4444-4444-8444-444444444444";
const itemId = "77777777-7777-4777-8777-777777777777";
const orderId = "99999999-9999-4999-8999-999999999999";
const giftCardId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const userId = "11111111-1111-4111-8111-111111111111";
const savedAddressId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const preOrderSlotId = "12121212-1212-4121-8121-121212121212";
const preOrderSlotItemId = "34343434-3434-4343-8343-343434343434";
const operatingHours = {
  monday: ["00:00-23:59"],
  tuesday: ["00:00-23:59"],
  wednesday: ["00:00-23:59"],
  thursday: ["00:00-23:59"],
  friday: ["00:00-23:59"],
  saturday: ["00:00-23:59"],
  sunday: ["00:00-23:59"],
};

function decimal(value: number) {
  return { toNumber: () => value };
}

function outletMetadata(
  zoneOverrides: Record<string, unknown> = {},
  outletOverrides: Record<string, unknown> = {},
) {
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
    operatingHours,
    orderingOverride: null,
    orderingOverrideUntil: null,
    paymentSettings: {
      online: { enabled: true, guestsEnabled: true },
      cod: { enabled: true, guestsEnabled: true },
      payAtPickup: { enabled: true, guestsEnabled: true },
    },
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
    ...outletOverrides,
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

function menuItemSnapshot(priceMinor = 540) {
  return {
    ...menuItem(priceMinor),
    sku: "P65",
    brand: {
      id: "66666666-6666-4666-8666-666666666666",
      name: "Daddy's Kitchen",
    },
    kitchen: {
      id: "55555555-5555-4555-8555-555555555555",
      name: "Hot Kitchen",
    },
  };
}

function preOrderSlot(overrides: Record<string, unknown> = {}) {
  return {
    id: preOrderSlotId,
    outletId,
    kitchenId: "55555555-5555-4555-8555-555555555555",
    code: "DINNER",
    name: "Dinner Preorder",
    fulfillmentDate: new Date("2026-06-20T00:00:00.000Z"),
    orderCutoffAt: new Date("2099-06-19T18:00:00.000Z"),
    amendmentCutoffAt: new Date("2099-06-19T12:00:00.000Z"),
    cancellationWindowHours: 24,
    advanceCapacity: 1,
    payLaterCapacity: 1,
    isActive: true,
    ...overrides,
  };
}

function preOrderSlotItem(overrides: Record<string, unknown> = {}) {
  return {
    id: preOrderSlotItemId,
    slotId: preOrderSlotId,
    menuItemId: itemId,
    mode: "advance",
    depositType: "fixed_amount",
    depositValueMinor: 200,
    depositBasisPoints: null,
    isActive: true,
    ...overrides,
  };
}

function preOrderMenuItem(priceMinor = 540) {
  return {
    ...menuItem(priceMinor),
    isPreOrderOnly: true,
    preOrderMode: "advance",
    preOrderSlotItems: [
      {
        ...preOrderSlotItem(),
        slot: preOrderSlot(),
      },
    ],
  };
}

function orderBody(overrides: Record<string, unknown> = {}) {
  return {
    outletCode: "VIZAG-01",
    orderTiming: "instant",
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

function signedInAuthorization() {
  return {
    user: { id: userId, name: "Signed In User", email: "user@example.com" },
    memberships: [],
    accessibleOutlets: [],
    hasAdminAccess: false,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  };
}

function savedAddressRow(overrides: Record<string, unknown> = {}) {
  return {
    id: savedAddressId,
    userId,
    market: "IN",
    label: "Home",
    recipientName: "Saved Recipient",
    phone: "+918888888888",
    addressLine1: "22 Saved Street",
    addressLine2: "Apt 4",
    locality: "MVP Colony",
    city: "Visakhapatnam",
    state: "AP",
    countryCode: "IN",
    postalCode: "530017",
    latitude: decimal(17.6869),
    longitude: decimal(83.2186),
    deliveryInstructions: "Use side gate",
    isDefault: true,
    isActive: true,
    createdAt: new Date("2026-05-01T12:00:00.000Z"),
    updatedAt: new Date("2026-05-02T12:00:00.000Z"),
    deletedAt: null,
    deletedBy: null,
    ...overrides,
  };
}

function giftCardRow(overrides: Record<string, unknown> = {}) {
  return {
    id: giftCardId,
    code: "GIFT1000",
    market: "IN",
    currencyCode: "INR",
    status: "active",
    currentBalanceMinor: 1000,
    expiresAt: null,
    recipientUserId: userId,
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
    giftCardMinor: 0,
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

function trackedOrderRow(overrides: Record<string, unknown> = {}) {
  return {
    id: orderId,
    publicId: "ord_public_123",
    isGuest: true,
    market: "IN",
    status: "placed",
    fulfillmentType: "delivery",
    currencyCode: "INR",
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
    _count: { items: 1 },
    ...overrides,
  };
}

function cancellablePreOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: orderId,
    publicId: "ord_public_123",
    userId,
    isGuest: false,
    market: "IN",
    status: "placed",
    scheduledFor: new Date("2099-06-20T00:00:00.000Z"),
    preOrder: {
      id: "preorder-1",
      orderId,
      fulfillmentDate: new Date("2099-06-20T00:00:00.000Z"),
      cancelledAt: null,
      slot: { cancellationWindowHours: 24 },
    },
    payments: [],
    ...overrides,
  };
}

function completedPayment(overrides: Record<string, unknown> = {}) {
  return {
    id: "payment-1",
    status: "completed",
    amountMinor: 1000,
    refunds: [],
    createdAt: new Date("2026-05-14T12:00:01.000Z"),
    ...overrides,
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
    dbMocks.orderUpdateMany.mockResolvedValue({ count: 1 });
    dbMocks.transaction.mockImplementation(async (callback) =>
      callback(mockPrisma),
    );
    dbMocks.orderIdempotencyKeyFindUnique.mockResolvedValue(null);
    dbMocks.orderIdempotencyKeyCreate.mockResolvedValue({ id: "idem-1" });
    dbMocks.orderIdempotencyKeyUpdate.mockResolvedValue({ id: "idem-1" });
    dbMocks.orderCreate.mockResolvedValue({
      id: orderId,
      publicId: "ord_public_123",
    });
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
    dbMocks.giftCardFindFirst.mockResolvedValue(null);
    dbMocks.giftCardUpdateMany.mockResolvedValue({ count: 1 });
    dbMocks.paymentCreate.mockResolvedValue({ id: "payment-gift-card" });
    dbMocks.giftCardLedgerCreate.mockResolvedValue({ id: "ledger-gift-card" });
    dbMocks.preOrderGroupBy.mockResolvedValue([]);
    dbMocks.preOrderCount.mockResolvedValue(0);
    dbMocks.preOrderSlotItemFindMany.mockResolvedValue([]);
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
        giftCardMinor: 0,
        donationMinor: 0,
        totalMinor: 4080,
        balanceDueMinor: 4080,
        minimumOrderMinor: 500,
        minimumOrderMet: true,
        maximumOrderMinor: 5000000,
        maximumOrderMet: true,
      },
      payment: {
        method: "cod",
        status: "pending",
        amountMinor: 4080,
        paidMinor: 0,
        balanceDueMinor: 4080,
        instrument: null,
        giftCardMinor: 0,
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

  it("rejects guest COD when the outlet policy disables guest COD", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(
      outletMetadata(
        {},
        {
          paymentSettings: {
            online: { enabled: true, guestsEnabled: true },
            cod: { enabled: true, guestsEnabled: false },
            payAtPickup: { enabled: true, guestsEnabled: true },
          },
        },
      ),
    );
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValueOnce([menuItem()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-cod-disabled")
      .send(orderBody());

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.message).toBe(
      "Selected payment method is not available for this checkout.",
    );
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
  });

  it("rejects direct online order creation when payment is due", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-online-order-1")
      .send(orderBody({ paymentMethod: "online" }));

    expect(response.status).toBe(422);
    expect(response.body.data).toEqual(undefined);
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
  });

  it("creates a delivery order with a serviceable postal code and no coordinates", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-no-coordinates")
      .send(orderBody({ latitude: undefined, longitude: undefined }));

    expect(response.status).toBe(201);
    expect(response.body.data.totals.deliveryFeeMinor).toBe(3000);
    expect(dbMocks.orderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          deliveryZoneId: zoneId,
          postalCode: "530001",
          latitude: null,
          longitude: null,
        }),
      }),
    );
  });

  it("rejects delivery order creation for an unserviceable postal code", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValueOnce([menuItem()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-unserviceable-postal")
      .send(
        orderBody({
          deliveryAddress: {
            line1: "10 Beach Road",
            city: "Visakhapatnam",
            postalCode: "530999",
          },
          latitude: undefined,
          longitude: undefined,
        }),
      );

    expect(response.status).toBe(422);
    expect(response.body.error.details).toContainEqual({
      path: "checkout",
      message:
        "Delivery is not available for this postal code from the selected outlet.",
    });
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
  });

  it("redeems a gift card as partial payment when the recipient account checks out", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.savedAddressFindFirst.mockResolvedValue(null);
    dbMocks.savedAddressCreate.mockResolvedValue({ id: savedAddressId });
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);
    dbMocks.giftCardFindFirst.mockResolvedValue(giftCardRow());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "account-order-gift-card")
      .send(orderBody({ giftCardCode: "GIFT1000" }));

    expect(response.status).toBe(201);
    expect(response.body.data.totals).toEqual(
      expect.objectContaining({
        totalMinor: 4080,
        giftCardMinor: 1000,
        balanceDueMinor: 3080,
      }),
    );
    expect(response.body.data.payment).toEqual(
      expect.objectContaining({
        amountMinor: 3080,
        paidMinor: 1000,
        balanceDueMinor: 3080,
      }),
    );
    expect(dbMocks.orderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          giftCardMinor: 1000,
          paidMinor: 1000,
          balanceDueMinor: 3080,
          payments: {
            create: expect.objectContaining({
              gateway: "cod",
              amountMinor: 3080,
            }),
          },
        }),
      }),
    );
    expect(dbMocks.giftCardUpdateMany).toHaveBeenCalledWith({
      where: {
        id: giftCardId,
        status: "active",
        currentBalanceMinor: { gte: 1000 },
        deletedAt: null,
      },
      data: {
        currentBalanceMinor: { decrement: 1000 },
        status: "exhausted",
      },
    });
    expect(dbMocks.paymentCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        orderId,
        type: "gift_card",
        status: "completed",
        gateway: "gift_card",
        amountMinor: 1000,
        currencyCode: "INR",
        gatewayReference: "GIFT1000",
      }),
      select: { id: true },
    });
    expect(dbMocks.giftCardLedgerCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        giftCardId,
        orderId,
        paymentId: "payment-gift-card",
        entryType: "redemption",
        amountMinor: 1000,
        balanceAfterMinor: 0,
      }),
    });
  });

  it("redeems multiple gift cards as stacked partial payment", async () => {
    const secondGiftCardId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.savedAddressFindFirst.mockResolvedValue(null);
    dbMocks.savedAddressCreate.mockResolvedValue({ id: savedAddressId });
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);
    dbMocks.giftCardFindFirst
      .mockResolvedValueOnce(
        giftCardRow({
          code: "GIFT300A",
          currentBalanceMinor: 300,
        }),
      )
      .mockResolvedValueOnce(
        giftCardRow({
          id: secondGiftCardId,
          code: "GIFT300B",
          currentBalanceMinor: 300,
        }),
      )
      .mockResolvedValueOnce(
        giftCardRow({
          code: "GIFT300A",
          currentBalanceMinor: 300,
        }),
      )
      .mockResolvedValueOnce(
        giftCardRow({
          id: secondGiftCardId,
          code: "GIFT300B",
          currentBalanceMinor: 300,
        }),
      );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "account-order-stacked-gift-cards")
      .send(orderBody({ giftCardCodes: ["GIFT300A", "GIFT300B"] }));

    expect(response.status).toBe(201);
    expect(response.body.data.totals).toEqual(
      expect.objectContaining({
        totalMinor: 4080,
        giftCardMinor: 600,
        balanceDueMinor: 3480,
      }),
    );
    expect(response.body.data.payment).toEqual(
      expect.objectContaining({
        amountMinor: 3480,
        paidMinor: 600,
        balanceDueMinor: 3480,
      }),
    );
    expect(dbMocks.giftCardUpdateMany).toHaveBeenCalledTimes(2);
    expect(dbMocks.paymentCreate).toHaveBeenCalledTimes(2);
    expect(dbMocks.giftCardLedgerCreate).toHaveBeenCalledTimes(2);
    expect(dbMocks.giftCardUpdateMany).toHaveBeenNthCalledWith(1, {
      where: {
        id: giftCardId,
        status: "active",
        currentBalanceMinor: { gte: 300 },
        deletedAt: null,
      },
      data: {
        currentBalanceMinor: { decrement: 300 },
        status: "exhausted",
      },
    });
    expect(dbMocks.giftCardUpdateMany).toHaveBeenNthCalledWith(2, {
      where: {
        id: secondGiftCardId,
        status: "active",
        currentBalanceMinor: { gte: 300 },
        deletedAt: null,
      },
      data: {
        currentBalanceMinor: { decrement: 300 },
        status: "exhausted",
      },
    });
  });

  it("rejects gift card redemption for a guest checkout", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);
    dbMocks.giftCardFindFirst.mockResolvedValue(giftCardRow());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-order-gift-card")
      .send(orderBody({ giftCardCode: "GIFT1000" }));

    expect(response.status).toBe(422);
    expect(dbMocks.giftCardUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects a gift card registered to a different account", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.savedAddressFindFirst.mockResolvedValue(null);
    dbMocks.savedAddressCreate.mockResolvedValue({ id: savedAddressId });
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);
    dbMocks.giftCardFindFirst.mockResolvedValue(
      giftCardRow({ recipientUserId: "99999999-9999-4999-8999-999999999999" }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "account-order-foreign-gift-card")
      .send(orderBody({ giftCardCode: "GIFT1000" }));

    expect(response.status).toBe(422);
    expect(dbMocks.giftCardUpdateMany).not.toHaveBeenCalled();
  });

  it("creates a signed-in delivery order without a guest tracking cookie", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.savedAddressFindFirst.mockResolvedValue(null);
    dbMocks.savedAddressCreate.mockResolvedValue({ id: savedAddressId });
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "account-order-inline")
      .send(orderBody());

    expect(response.status).toBe(201);
    expect(response.headers["set-cookie"]).toBeUndefined();
    expect(response.body.data.publicId).toBe("ord_public_123");
    expect(dbMocks.savedAddressFindFirst).toHaveBeenCalledWith({
      where: {
        userId,
        market: "IN",
        isActive: true,
        deletedAt: null,
      },
      select: { id: true },
    });
    expect(dbMocks.savedAddressCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId,
        market: "IN",
        label: "10 Beach Road",
        recipientName: "Guest Customer",
        phone: "+919999999999",
        addressLine1: "10 Beach Road",
        city: "Visakhapatnam",
        countryCode: "IN",
        postalCode: "530001",
        deliveryInstructions: "Ring the bell",
        isDefault: true,
        isActive: true,
      }),
      select: { id: true },
    });
    expect(dbMocks.orderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId,
          isGuest: false,
          savedAddressId,
          addressLine1: "10 Beach Road",
          countryCode: "IN",
          deliveryRecipient: "Guest Customer",
          statusLogs: {
            create: expect.objectContaining({
              actorUserId: userId,
              note: "Customer order placed.",
            }),
          },
        }),
      }),
    );
  });

  it("creates a signed-in delivery order from a saved address snapshot", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.savedAddressFindFirst.mockResolvedValue(savedAddressRow());
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([
      serviceabilityOutlet({ code: "530017" }),
    ]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([menuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "account-order-saved-address")
      .send(
        orderBody({
          savedAddressId,
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
        }),
      );

    expect(response.status).toBe(201);
    expect(response.headers["set-cookie"]).toBeUndefined();
    expect(dbMocks.savedAddressFindFirst).toHaveBeenCalledWith({
      where: {
        id: savedAddressId,
        userId,
        market: "IN",
        isActive: true,
        deletedAt: null,
      },
    });
    expect(dbMocks.outletFindMany).toHaveBeenCalled();
    expect(dbMocks.orderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId,
          isGuest: false,
          savedAddressId,
          deliveryRecipient: "Saved Recipient",
          deliveryPhone: "+918888888888",
          addressLine1: "22 Saved Street",
          addressLine2: "Apt 4",
          locality: "MVP Colony",
          city: "Visakhapatnam",
          state: "AP",
          countryCode: "IN",
          postalCode: "530017",
          latitude: 17.6869,
          longitude: 83.2186,
          deliveryInstructions: "Use side gate",
        }),
      }),
    );
  });

  it("rejects saved address order creation when revalidation no longer serves its postal code", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.savedAddressFindFirst.mockResolvedValue(savedAddressRow());
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.outletFindMany.mockResolvedValue([serviceabilityOutlet()]);
    dbMocks.menuItemFindMany.mockResolvedValueOnce([menuItem()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "account-order-saved-address-unserviceable")
      .send(
        orderBody({
          savedAddressId,
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
        }),
      );

    expect(response.status).toBe(422);
    expect(response.body.error.details).toContainEqual({
      path: "checkout",
      message:
        "Delivery is not available for this postal code from the selected outlet.",
    });
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
  });

  it("rejects saved address checkout for anonymous guests", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-saved-address")
      .send(
        orderBody({
          savedAddressId,
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
        }),
      );

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual([
      {
        path: "savedAddressId",
        message: "Sign in to use a saved address.",
      },
    ]);
    expect(dbMocks.savedAddressFindFirst).not.toHaveBeenCalled();
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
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
          giftCardMinor: 0,
          donationMinor: 0,
          totalMinor: 4080,
          balanceDueMinor: 4080,
          minimumOrderMinor: 500,
          minimumOrderMet: true,
          maximumOrderMinor: 5000000,
          maximumOrderMet: true,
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

  it("rejects a pre-order placed by an anonymous guest", async () => {
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.preOrderSlotFindFirst.mockResolvedValue(preOrderSlot());
    dbMocks.preOrderSlotItemFindMany.mockResolvedValue([preOrderSlotItem()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([preOrderMenuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "guest-preorder-blocked")
      .send(
        orderBody({
          orderTiming: "pre_order",
          fulfillmentType: "pickup",
          paymentMethod: "pay_at_pickup",
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
          preOrderSlotId,
          preOrderSlotItemId,
          preOrderMode: "advance",
          fulfillmentDate: "2026-06-20",
          items: [{ menuItemId: itemId, preOrderSlotItemId, quantity: 2 }],
        }),
      );

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
  });

  it("creates an advance preorder with scheduled order, preorder row, and advance payment", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.preOrderSlotFindFirst.mockResolvedValue(preOrderSlot());
    dbMocks.preOrderSlotItemFindMany.mockResolvedValue([preOrderSlotItem()]);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([preOrderMenuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "preorder-advance")
      .send(
        orderBody({
          orderTiming: "pre_order",
          fulfillmentType: "pickup",
          paymentMethod: "pay_at_pickup",
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
          preOrderSlotId,
          preOrderSlotItemId,
          preOrderMode: "advance",
          fulfillmentDate: "2026-06-20",
          items: [
            {
              menuItemId: itemId,
              preOrderSlotItemId,
              quantity: 2,
              note: "Extra spicy",
            },
          ],
        }),
      );

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        publicId: "ord_public_123",
        totals: expect.objectContaining({
          subtotalMinor: 1080,
          totalMinor: 1080,
          giftCardMinor: 0,
          balanceDueMinor: 680,
        }),
        payment: expect.objectContaining({
          method: "pay_at_pickup",
          amountMinor: 400,
          paidMinor: 400,
          balanceDueMinor: 680,
        }),
      }),
    );
    expect(dbMocks.preOrderCount).toHaveBeenCalledWith({
      where: {
        slotId: preOrderSlotId,
        mode: "advance",
        cancelledAt: null,
        order: { cancelledAt: null },
      },
    });
    expect(dbMocks.orderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          scheduledFor: new Date("2026-06-20T00:00:00.000Z"),
          paidMinor: 400,
          balanceDueMinor: 680,
          payments: {
            create: expect.objectContaining({
              type: "advance",
              gateway: "pay_at_pickup",
              amountMinor: 400,
              metadata: expect.objectContaining({
                orderTiming: "pre_order",
                preOrderMode: "advance",
              }),
            }),
          },
          preOrder: {
            create: {
              slotId: preOrderSlotId,
              mode: "advance",
              fulfillmentDate: new Date("2026-06-20T00:00:00.000Z"),
              advanceDueMinor: 400,
              amendmentCutoffAt: new Date("2099-06-19T12:00:00.000Z"),
            },
          },
        }),
      }),
    );
  });

  it("rechecks preorder capacity inside the order transaction", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.outletFindFirst.mockResolvedValue(outletMetadata());
    dbMocks.preOrderSlotFindFirst.mockResolvedValue(preOrderSlot());
    dbMocks.preOrderSlotItemFindMany.mockResolvedValue([preOrderSlotItem()]);
    dbMocks.preOrderCount.mockResolvedValue(1);
    dbMocks.menuItemFindMany
      .mockResolvedValueOnce([preOrderMenuItem()])
      .mockResolvedValueOnce([menuItemSnapshot()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders")
      .set("x-dk-market", "IN")
      .set("Idempotency-Key", "preorder-capacity")
      .send(
        orderBody({
          orderTiming: "pre_order",
          fulfillmentType: "pickup",
          paymentMethod: "pay_at_pickup",
          deliveryAddress: undefined,
          latitude: undefined,
          longitude: undefined,
          preOrderSlotId,
          preOrderSlotItemId,
          preOrderMode: "advance",
          fulfillmentDate: "2026-06-20",
          items: [
            {
              menuItemId: itemId,
              preOrderSlotItemId,
              quantity: 2,
            },
          ],
        }),
      );

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual([
      {
        path: "preOrderSlotId",
        message: "Selected preorder slot is fully booked.",
      },
    ]);
    expect(dbMocks.orderCreate).not.toHaveBeenCalled();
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
    expect(response.body.error.message).toBe(
      "Idempotency-Key header is required.",
    );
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
    expect(response.body.data.preOrder).toBeNull();
  });

  it("exposes a pre-order summary on order details for pre-order bookings", async () => {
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
      .set("Idempotency-Key", "guest-preorder-detail")
      .send(orderBody());

    dbMocks.orderFindFirst.mockResolvedValue(
      persistedOrder({
        paidMinor: 200,
        balanceDueMinor: 3880,
        preOrder: {
          mode: "advance",
          fulfillmentDate: new Date("2026-06-20T00:00:00.000Z"),
          slot: { slotTime: "19:00", cancellationWindowHours: 24 },
        },
      }),
    );

    const response = await request(app)
      .get("/api/v1/orders/ord_public_123")
      .set("x-dk-market", "IN")
      .set("Cookie", asCookieHeader(createResponse.headers["set-cookie"]));

    expect(response.status).toBe(200);
    expect(response.body.data.preOrder).toEqual({
      fulfillmentDate: "2026-06-20",
      slotTime: "19:00",
      mode: "advance",
      depositPaidMinor: 200,
      balanceDueMinor: 3880,
      cancellationWindowHours: 24,
      cancellationCutoffAt: "2026-06-19T00:00:00.000Z",
    });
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

  it("lists customer-safe guest tracked order summaries for valid cookies", async () => {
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
      .set("Idempotency-Key", "guest-order-tracked-list")
      .send(orderBody());

    dbMocks.orderFindMany.mockResolvedValue([trackedOrderRow()]);

    const response = await request(app)
      .get("/api/v1/orders/tracked")
      .set("x-dk-market", "IN")
      .set("Cookie", asCookieHeader(createResponse.headers["set-cookie"]));

    expect(response.status).toBe(200);
    expect(dbMocks.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          market: "IN",
          isGuest: true,
          publicId: { in: ["ord_public_123"] },
        },
      }),
    );
    expect(response.body).toEqual({
      data: {
        orders: [
          {
            publicId: "ord_public_123",
            status: "placed",
            fulfillmentType: "delivery",
            outlet: {
              id: outletId,
              code: "VIZAG-01",
              name: "Vizag Outlet",
              city: "Visakhapatnam",
            },
            itemCount: 1,
            currencyCode: "INR",
            totalMinor: 4080,
            paidMinor: 0,
            balanceDueMinor: 4080,
            placedAt: "2026-05-14T12:00:00.000Z",
            trackingUrl: "/orders/ord_public_123",
            preOrder: null,
          },
        ],
      },
    });
    expect(response.body.data.orders[0].customerEmail).toBeUndefined();
  });

  it("ignores invalid guest tracking cookies", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/orders/tracked")
      .set("x-dk-market", "IN")
      .set("Cookie", "dk_order_tracking_ord_public_123=not-a-valid-token");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { orders: [] } });
    expect(dbMocks.orderFindMany).not.toHaveBeenCalled();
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

  it("cancels a preorder outside the cancellation window and queues refunds", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(
      cancellablePreOrder({ payments: [completedPayment()] }),
    );
    dbMocks.preOrderUpdate.mockResolvedValue({ id: "preorder-1" });
    dbMocks.refundCreate.mockResolvedValue({ id: "refund-1" });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders/ord_public_123/cancel")
      .set("x-dk-market", "IN")
      .send({ reason: "Plans changed" });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        publicId: "ord_public_123",
        status: "cancelled",
        refundEligibleMinor: 1000,
        refundStatus: "pending",
      }),
    );
    expect(dbMocks.orderUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: orderId, status: { not: "cancelled" } },
        data: expect.objectContaining({
          status: "cancelled",
          cancelledAt: expect.any(Date),
        }),
      }),
    );
    expect(dbMocks.orderStatusLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          orderId,
          actorUserId: userId,
          status: "cancelled",
          note: "Plans changed",
          metadata: expect.objectContaining({
            source: "customer_preorder_cancellation",
            refundStatus: "pending",
          }),
        }),
      }),
    );
    expect(dbMocks.preOrderUpdate).toHaveBeenCalledWith({
      where: { orderId },
      data: { cancelledAt: expect.any(Date) },
    });
    expect(dbMocks.refundCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        paymentId: "payment-1",
        orderId,
        createdByUserId: userId,
        status: "pending",
        amountMinor: 1000,
        reason: "Plans changed",
      }),
    });
  });

  it("cancels inside the preorder cancellation window without releasing capacity", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(
      cancellablePreOrder({
        preOrder: {
          id: "preorder-1",
          orderId,
          fulfillmentDate: new Date("2099-06-20T00:00:00.000Z"),
          cancelledAt: null,
          slot: { cancellationWindowHours: 1_000_000 },
        },
        payments: [completedPayment()],
      }),
    );
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders/ord_public_123/cancel")
      .set("x-dk-market", "IN")
      .send({ reason: "Too late" });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(
      expect.objectContaining({
        refundEligibleMinor: 0,
        refundStatus: "non_refundable",
      }),
    );
    expect(dbMocks.orderUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "cancelled",
          cancelledAt: null,
        }),
      }),
    );
    expect(dbMocks.orderStatusLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          orderId,
          status: "cancelled",
          note: "Too late",
          metadata: expect.objectContaining({
            source: "customer_preorder_cancellation",
            refundStatus: "non_refundable",
          }),
        }),
      }),
    );
    expect(dbMocks.preOrderUpdate).not.toHaveBeenCalled();
    expect(dbMocks.refundCreate).not.toHaveBeenCalled();
  });

  it("rejects cancellation for non-preorder orders", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      signedInAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(
      cancellablePreOrder({ preOrder: null, payments: [] }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/orders/ord_public_123/cancel")
      .set("x-dk-market", "IN")
      .send({ reason: "No longer needed" });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
    expect(dbMocks.orderUpdate).not.toHaveBeenCalled();
  });
});
