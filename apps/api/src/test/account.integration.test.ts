import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const retentionMocks = vi.hoisted(() => ({
  eraseUserPersonalData: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  orderFindMany: vi.fn(),
  orderFindFirst: vi.fn(),
  userFindUnique: vi.fn(),
  userUpdate: vi.fn(),
  customerProfileUpsert: vi.fn(),
  savedAddressFindMany: vi.fn(),
  savedAddressFindFirst: vi.fn(),
  savedAddressCreate: vi.fn(),
  savedAddressUpdate: vi.fn(),
  savedAddressUpdateMany: vi.fn(),
  savedAddressDelete: vi.fn(),
  transaction: vi.fn(async (callback: (tx: unknown) => unknown) =>
    callback(mockPrisma),
  ),
}));

const mockPrisma = vi.hoisted(() => ({
  order: {
    findMany: dbMocks.orderFindMany,
    findFirst: dbMocks.orderFindFirst,
  },
  user: {
    findUnique: dbMocks.userFindUnique,
    update: dbMocks.userUpdate,
  },
  customerProfile: {
    upsert: dbMocks.customerProfileUpsert,
  },
  savedAddress: {
    findMany: dbMocks.savedAddressFindMany,
    findFirst: dbMocks.savedAddressFindFirst,
    create: dbMocks.savedAddressCreate,
    update: dbMocks.savedAddressUpdate,
    updateMany: dbMocks.savedAddressUpdateMany,
    delete: dbMocks.savedAddressDelete,
  },
  $transaction: dbMocks.transaction,
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/retention/soft-delete-retention.js", () => ({
  eraseUserPersonalData: retentionMocks.eraseUserPersonalData,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_context: unknown, callback: () => unknown) =>
    callback(),
  prisma: mockPrisma,
}));

const userId = "11111111-1111-1111-1111-111111111111";
const orderPublicId = "ord_account_123";
const orderId = "99999999-9999-4999-8999-999999999999";
const outletId = "33333333-3333-4333-8333-333333333333";
const addressId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const placedAt = new Date("2026-06-01T10:00:00.000Z");
const updatedAt = new Date("2026-06-02T10:00:00.000Z");

function decimal(value: number) {
  return { toNumber: () => value };
}

function orderListRow() {
  return {
    id: orderId,
    publicId: orderPublicId,
    status: "placed",
    fulfillmentType: "delivery",
    currencyCode: "INR",
    totalMinor: 1299,
    paidMinor: 0,
    balanceDueMinor: 1299,
    placedAt,
    outlet: {
      id: outletId,
      code: "BOM-01",
      name: "Mumbai Outlet",
      city: "Mumbai",
    },
    _count: { items: 2 },
  };
}

function orderDetailRow() {
  return {
    ...orderListRow(),
    savedAddressId: addressId,
    customerName: "Test User",
    customerEmail: "test.user@example.com",
    customerPhone: "+919999999999",
    customerNote: null,
    addressLine1: "Flat 1",
    addressLine2: "Main Road",
    city: "Mumbai",
    postalCode: "400001",
    deliveryInstructions: "Ring bell",
    subtotalMinor: 1000,
    deliveryFeeMinor: 100,
    taxMinor: 50,
    discountMinor: 0,
    feeMinor: 0,
    donationMinor: 149,
    items: [
      {
        id: "88888888-8888-4888-8888-888888888888",
        menuItemId: "77777777-7777-4777-8777-777777777777",
        itemName: "Biryani",
        brandName: "Daddy's Kitchen",
        categoryName: "Rice",
        quantity: 2,
        unitPriceMinor: 500,
        lineTotalMinor: 1000,
        note: null,
      },
    ],
    adjustments: [
      {
        kind: "tax",
        code: "IN_GST",
        name: "GST",
        amountMinor: 50,
        rateBps: 500,
        taxableAmountMinor: 1000,
      },
    ],
    payments: [
      {
        gateway: "cod",
        id: "55555555-5555-4555-8555-555555555555",
        status: "completed",
        currencyCode: "INR",
        amountMinor: 1299,
        refunds: [],
      },
    ],
  };
}

function refundedOrderRow() {
  return {
    ...orderListRow(),
    payments: [
      {
        id: "55555555-5555-4555-8555-555555555555",
        type: "full",
        status: "completed",
        gateway: "stripe",
        amountMinor: 1299,
        currencyCode: "INR",
        refunds: [
          {
            id: "66666666-6666-4666-8666-666666666666",
            orderId,
            paymentId: "55555555-5555-4555-8555-555555555555",
            status: "completed",
            amountMinor: 1299,
            reason: "Customer cancellation",
            gatewayReference: "re_123",
            failureMessage: null,
            createdAt: new Date("2026-06-03T10:00:00.000Z"),
            processedAt: new Date("2026-06-03T10:05:00.000Z"),
          },
        ],
      },
    ],
  };
}

function profileRow(overrides: Record<string, unknown> = {}) {
  return {
    id: userId,
    name: "Test User",
    email: "test.user@example.com",
    customerProfile: {
      phone: "+919999999999",
      preferredRegionCode: "BOM",
      marketingOptIn: true,
      lastOrderAt: placedAt,
    },
    ...overrides,
  };
}

function savedAddressRow(overrides: Record<string, unknown> = {}) {
  return {
    id: addressId,
    userId,
    market: "IN",
    label: "Home",
    recipientName: "Test User",
    phone: "+919999999999",
    addressLine1: "Flat 1",
    addressLine2: "Main Road",
    locality: "Fort",
    city: "Mumbai",
    state: "MH",
    countryCode: "IN",
    postalCode: "400001",
    latitude: decimal(19.076),
    longitude: decimal(72.8777),
    deliveryInstructions: "Ring bell",
    isDefault: true,
    isActive: true,
    createdAt: placedAt,
    updatedAt,
    deletedAt: null,
    deletedBy: null,
    ...overrides,
  };
}

describe("account routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    retentionMocks.eraseUserPersonalData.mockReset();
    for (const mock of Object.values(dbMocks)) {
      mock.mockReset();
    }
    dbMocks.transaction.mockImplementation(
      async (callback: (tx: unknown) => unknown) => callback(mockPrisma),
    );
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        memberships: [
          {
            id: "22222222-2222-2222-2222-222222222222",
            role: "super_admin",
            outletId: null,
            outletCode: null,
            outletName: null,
            outletCity: null,
          },
          {
            id: "77777777-7777-7777-7777-777777777777",
            role: "outlet_admin",
            outletId: "33333333-3333-3333-3333-333333333333",
            outletCode: "BOM-01",
            outletName: "Mumbai Outlet",
            outletCity: "Mumbai",
          },
        ],
      }),
    );
    retentionMocks.eraseUserPersonalData.mockResolvedValue({
      success: true,
      anonymized: true,
    });
  });

  it("returns the signed-in account payload and preserves the request id", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/account/me")
      .set("x-dk-market", "IN")
      .set("x-request-id", "req-account-123");

    expect(response.status).toBe(200);
    expect(response.headers["x-request-id"]).toBe("req-account-123");
    expect(response.body).toEqual({
      data: {
        message: "Signed-in customer session is active.",
        market: "IN",
        user: {
          id: "11111111-1111-1111-1111-111111111111",
          name: "Test User",
          email: "test.user@example.com",
        },
        memberships: [
          {
            id: "22222222-2222-2222-2222-222222222222",
            role: "super_admin",
            outletCode: null,
            outletName: null,
          },
          {
            id: "77777777-7777-7777-7777-777777777777",
            role: "outlet_admin",
            outletCode: "BOM-01",
            outletName: "Mumbai Outlet",
          },
        ],
      },
    });
  });

  it("erases the signed-in account personal data", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/account/erasure")
      .set("x-dk-market", "UK")
      .set("x-request-id", "req-erasure-123");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        success: true,
        anonymized: true,
      },
    });
    expect(retentionMocks.eraseUserPersonalData).toHaveBeenCalledWith(
      "11111111-1111-1111-1111-111111111111",
    );
  });

  it("lists only signed-in account orders for the active market", async () => {
    dbMocks.orderFindMany.mockResolvedValue([orderListRow()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/account/orders")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { market: "IN", userId, isGuest: false },
      }),
    );
    expect(response.body).toEqual({
      data: {
        orders: [
          {
            publicId: orderPublicId,
            status: "placed",
            fulfillmentType: "delivery",
            outlet: {
              id: outletId,
              code: "BOM-01",
              name: "Mumbai Outlet",
              city: "Mumbai",
            },
            itemCount: 2,
            currencyCode: "INR",
            totalMinor: 1299,
            paidMinor: 0,
            balanceDueMinor: 1299,
            placedAt: placedAt.toISOString(),
            preOrder: null,
          },
        ],
      },
    });
  });

  it("returns signed-in account order detail", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(orderDetailRow());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/account/orders/${orderPublicId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.orderFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          market: "IN",
          publicId: orderPublicId,
          userId,
          isGuest: false,
        },
      }),
    );
    expect(response.body.data).toMatchObject({
      publicId: orderPublicId,
      savedAddressId: addressId,
      customer: { name: "Test User", email: "test.user@example.com" },
      totals: { totalMinor: 1299, donationMinor: 149 },
      payment: { method: "cod", amountMinor: 1299 },
    });
  });

  it("lists only the signed-in customer's refunds for the active market", async () => {
    dbMocks.orderFindMany.mockResolvedValue([refundedOrderRow()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/account/refunds")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          market: "IN",
          userId,
          isGuest: false,
          payments: { some: { refunds: { some: {} } } },
        },
      }),
    );
    expect(response.body).toEqual({
      data: {
        refunds: [
          {
            id: "66666666-6666-4666-8666-666666666666",
            orderId,
            orderPublicId: orderPublicId,
            paymentId: "55555555-5555-4555-8555-555555555555",
            method: "card",
            gateway: "stripe",
            status: "completed",
            amountMinor: 1299,
            currencyCode: "INR",
            reason: "Customer cancellation",
            gatewayReference: "re_123",
            failureMessage: null,
            createdAt: "2026-06-03T10:00:00.000Z",
            processedAt: "2026-06-03T10:05:00.000Z",
          },
        ],
      },
    });
  });

  it("returns the customer profile", async () => {
    dbMocks.userFindUnique.mockResolvedValue(profileRow());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/account/profile")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        user: {
          id: userId,
          name: "Test User",
          email: "test.user@example.com",
        },
        customer: {
          phone: "+919999999999",
          preferredRegionCode: "BOM",
          marketingOptIn: true,
          lastOrderAt: placedAt.toISOString(),
        },
      },
    });
  });

  it("updates the customer profile", async () => {
    dbMocks.userUpdate.mockResolvedValue({ id: userId });
    dbMocks.customerProfileUpsert.mockResolvedValue({ id: "profile-1" });
    dbMocks.userFindUnique.mockResolvedValue(
      profileRow({ name: "Updated User" }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch("/api/v1/account/profile")
      .set("x-dk-market", "IN")
      .send({
        name: "Updated User",
        phone: "+911234567890",
        marketingOptIn: false,
      });

    expect(response.status).toBe(200);
    expect(dbMocks.userUpdate).toHaveBeenCalledWith({
      where: { id: userId },
      data: { name: "Updated User" },
    });
    expect(dbMocks.customerProfileUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId },
        update: expect.objectContaining({
          phone: "+911234567890",
          marketingOptIn: false,
        }),
      }),
    );
    expect(response.body.data.user.name).toBe("Updated User");
  });

  it("lists saved addresses", async () => {
    dbMocks.savedAddressFindMany.mockResolvedValue([savedAddressRow()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/account/addresses")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data.addresses[0]).toMatchObject({
      id: addressId,
      label: "Home",
      isDefault: true,
      latitude: 19.076,
      longitude: 72.8777,
    });
  });

  it("creates a default saved address and clears prior defaults", async () => {
    dbMocks.savedAddressUpdateMany.mockResolvedValue({ count: 1 });
    dbMocks.savedAddressCreate.mockResolvedValue(savedAddressRow());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/account/addresses")
      .set("x-dk-market", "IN")
      .send({
        label: "Home",
        recipientName: "Test User",
        phone: "+919999999999",
        addressLine1: "Flat 1",
        addressLine2: "Main Road",
        locality: "Fort",
        city: "Mumbai",
        state: "MH",
        countryCode: "in",
        postalCode: "400001",
        latitude: 19.076,
        longitude: 72.8777,
        deliveryInstructions: "Ring bell",
        isDefault: true,
      });

    expect(response.status).toBe(201);
    expect(dbMocks.savedAddressUpdateMany).toHaveBeenCalledWith({
      where: { userId, market: "IN", isActive: true, deletedAt: null },
      data: { isDefault: false },
    });
    expect(dbMocks.savedAddressCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          market: "IN",
          userId,
          countryCode: "IN",
          isDefault: true,
        }),
      }),
    );
    expect(response.body.data.id).toBe(addressId);
  });

  it("sets a first saved address as default even when not requested", async () => {
    dbMocks.savedAddressFindFirst.mockResolvedValue(null);
    dbMocks.savedAddressUpdateMany.mockResolvedValue({ count: 0 });
    dbMocks.savedAddressCreate.mockResolvedValue(savedAddressRow());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/account/addresses")
      .set("x-dk-market", "IN")
      .send({
        label: "Home",
        recipientName: "Test User",
        addressLine1: "Flat 1",
        countryCode: "IN",
        postalCode: "400001",
      });

    expect(response.status).toBe(201);
    expect(dbMocks.savedAddressFindFirst).toHaveBeenCalledWith({
      where: { userId, market: "IN", isActive: true, deletedAt: null },
      select: { id: true },
    });
    expect(dbMocks.savedAddressCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ isDefault: true }),
      }),
    );
  });

  it("updates a saved address default and clears other defaults", async () => {
    dbMocks.savedAddressFindFirst.mockResolvedValue({ id: addressId });
    dbMocks.savedAddressUpdateMany.mockResolvedValue({ count: 1 });
    dbMocks.savedAddressUpdate.mockResolvedValue(
      savedAddressRow({ label: "Office" }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch(`/api/v1/account/addresses/${addressId}`)
      .set("x-dk-market", "IN")
      .send({ label: "Office", isDefault: true });

    expect(response.status).toBe(200);
    expect(dbMocks.savedAddressUpdateMany).toHaveBeenCalledWith({
      where: {
        userId,
        market: "IN",
        isActive: true,
        deletedAt: null,
        NOT: { id: addressId },
      },
      data: { isDefault: false },
    });
    expect(response.body.data.label).toBe("Office");
  });

  it("soft-deletes a saved address by setting deletedAt and clearing default", async () => {
    dbMocks.savedAddressFindFirst.mockResolvedValue({ id: addressId });
    dbMocks.savedAddressUpdate.mockResolvedValue(
      savedAddressRow({ isActive: false }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .delete(`/api/v1/account/addresses/${addressId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.savedAddressUpdate).toHaveBeenCalledWith({
      where: { id: addressId },
      data: expect.objectContaining({
        isActive: false,
        isDefault: false,
        deletedBy: userId,
        deletedAt: expect.any(Date),
      }),
    });
    expect(dbMocks.savedAddressDelete).not.toHaveBeenCalled();
    expect(response.body).toEqual({ data: { id: addressId, deleted: true } });
  });

  it("rejects updating a soft-deleted saved address", async () => {
    dbMocks.savedAddressFindFirst.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch(`/api/v1/account/addresses/${addressId}`)
      .set("x-dk-market", "IN")
      .send({ label: "Office" });

    expect(response.status).toBe(404);
    expect(dbMocks.savedAddressFindFirst).toHaveBeenCalledWith({
      where: {
        id: addressId,
        userId,
        market: "IN",
        isActive: true,
        deletedAt: null,
      },
      select: { id: true },
    });
    expect(dbMocks.savedAddressUpdate).not.toHaveBeenCalled();
  });

  it("does not return inactive or soft-deleted addresses when listing", async () => {
    dbMocks.savedAddressFindMany.mockResolvedValue([]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/account/addresses")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.savedAddressFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId, market: "IN", isActive: true, deletedAt: null },
      }),
    );
    expect(response.body).toEqual({ data: { addresses: [] } });
  });

  it("rejects a different user's order detail", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/account/orders/${orderPublicId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(404);
    expect(dbMocks.orderFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          market: "IN",
          publicId: orderPublicId,
          userId,
          isGuest: false,
        },
      }),
    );
  });
});
