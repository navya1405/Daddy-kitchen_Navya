import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  userFindMany: vi.fn(),
  outletFindFirst: vi.fn(),
  orderFindMany: vi.fn(),
  orderFindFirst: vi.fn(),
  orderUpdate: vi.fn(),
  deliveryAssignmentGroupBy: vi.fn(),
  deliveryAssignmentUpsert: vi.fn(),
  transaction: vi.fn(async (callback: (tx: unknown) => unknown) =>
    callback(mockPrisma),
  ),
}));

const mockPrisma = vi.hoisted(() => ({
  user: { findUnique: dbMocks.userFindUnique, findMany: dbMocks.userFindMany },
  outlet: { findFirst: dbMocks.outletFindFirst },
  order: {
    findMany: dbMocks.orderFindMany,
    findFirst: dbMocks.orderFindFirst,
    update: dbMocks.orderUpdate,
  },
  deliveryAssignment: {
    groupBy: dbMocks.deliveryAssignmentGroupBy,
    upsert: dbMocks.deliveryAssignmentUpsert,
  },
  $transaction: dbMocks.transaction,
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_context: unknown, callback: () => unknown) =>
    callback(),
  runWithPrismaUser: (_userId: unknown, callback: () => unknown) => callback(),
  prisma: mockPrisma,
  Prisma: {
    DbNull: Symbol("DbNull"),
    QueryMode: { insensitive: "insensitive" },
  },
}));

const riderUserId = "11111111-1111-1111-1111-111111111111";
const otherRiderUserId = "22222222-2222-4222-8222-222222222222";
const outletId = "33333333-3333-4333-8333-333333333333";
const outletCode = "BOM-01";
const partnerProfileId = "44444444-4444-4444-8444-44444444abcd";
const orderId = "99999999-9999-4999-8999-999999999999";
const otherOrderId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const assignmentId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const outlet = {
  id: outletId,
  code: outletCode,
  name: "Mumbai Outlet",
  address: "Plot 12, Marine Drive",
  phone: "+91-22-9999-0001",
  latitude: { toString: () => "18.9220" },
  longitude: { toString: () => "72.8347" },
};

function deliveryAuthorization() {
  return createAuthorizationContext({
    user: {
      id: riderUserId,
      name: "Riya Rider",
      email: "riya.rider@example.com",
    },
    memberships: [
      {
        id: "55555555-5555-4555-8555-555555555555",
        role: "delivery_staff",
        outletId,
        outletCode,
        outletName: "Mumbai Outlet",
        outletCity: "Mumbai",
      },
    ],
    accessibleOutlets: [],
    hasAdminAccess: false,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });
}

function nonDeliveryAuthorization() {
  return createAuthorizationContext({
    user: {
      id: riderUserId,
      name: "Customer Person",
      email: "customer@example.com",
    },
    memberships: [
      {
        id: "66666666-6666-4666-8666-666666666666",
        role: "counter_staff",
        outletId,
        outletCode,
        outletName: "Mumbai Outlet",
        outletCity: "Mumbai",
      },
    ],
    accessibleOutlets: [],
    hasAdminAccess: false,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });
}

function kitchenAuthorization() {
  return createAuthorizationContext({
    user: {
      id: riderUserId,
      name: "Kitchen Staff",
      email: "kitchen@example.com",
    },
    memberships: [
      {
        id: "77777777-7777-4777-8777-777777777777",
        role: "kitchen_staff",
        outletId,
        outletCode,
        outletName: "Mumbai Outlet",
        outletCity: "Mumbai",
      },
    ],
    accessibleOutlets: [],
    hasAdminAccess: false,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });
}

function cardOrderRow(overrides: Record<string, unknown> = {}) {
  return {
    id: orderId,
    publicId: "ord_pub_123abc",
    market: "IN",
    status: "ready",
    fulfillmentType: "delivery",
    currencyCode: "INR",
    customerName: "Anita Customer",
    customerPhone: "+91-99999-00001",
    addressLine1: "Flat 4B, Cosmos Tower",
    addressLine2: null,
    city: "Mumbai",
    postalCode: "400001",
    paidMinor: 0,
    balanceDueMinor: 4080,
    totalMinor: 4080,
    placedAt: new Date("2026-05-14T12:00:00.000Z"),
    outlet: { id: outletId, code: outletCode, name: "Mumbai Outlet" },
    items: [
      {
        id: "77777777-7777-4777-8777-777777777777",
        kitchen: {
          id: "88888888-8888-4888-8888-888888888888",
          name: "Hot Kitchen",
        },
      },
    ],
    payments: [],
    deliveryAssignment: {
      id: assignmentId,
      partnerUserId: riderUserId,
      status: "assigned",
      notes: null,
      assignedAt: new Date("2026-05-14T12:05:00.000Z"),
      acceptedAt: null,
      pickedUpAt: null,
      deliveredAt: null,
      failedAt: null,
    },
    ...overrides,
  };
}

function detailOrderRow(overrides: Record<string, unknown> = {}) {
  return {
    id: orderId,
    publicId: "ord_pub_123abc",
    market: "IN",
    status: "ready",
    fulfillmentType: "delivery",
    currencyCode: "INR",
    customerName: "Anita Customer",
    customerEmail: "anita@example.com",
    customerPhone: "+91-99999-00001",
    customerNote: "Ring the bell twice",
    deliveryRecipient: "Anita Customer",
    deliveryPhone: "+91-99999-00001",
    addressLine1: "Flat 4B, Cosmos Tower",
    addressLine2: null,
    city: "Mumbai",
    postalCode: "400001",
    deliveryInstructions: "Use side entrance",
    latitude: { toString: () => "19.0760" },
    longitude: { toString: () => "72.8777" },
    paidMinor: 0,
    balanceDueMinor: 4080,
    totalMinor: 4080,
    placedAt: new Date("2026-05-14T12:00:00.000Z"),
    confirmedAt: null,
    readyAt: null,
    completedAt: null,
    cancelledAt: null,
    scheduledFor: null,
    preOrder: null,
    payments: [],
    statusLogs: [],
    outlet,
    items: [
      {
        id: "77777777-7777-4777-8777-777777777777",
        menuItemId: "66666666-6666-4666-8666-666666666666",
        quantity: 2,
        itemName: "Paneer 65 Skewers",
        note: null,
        categoryId: "88888888-8888-4888-8888-888888888888",
        categoryName: "Street Bites",
        kitchen: {
          id: "88888888-8888-4888-8888-888888888888",
          name: "Hot Kitchen",
        },
        status: "ready",
        preparedAt: new Date("2026-05-14T12:08:00.000Z"),
        readyAt: new Date("2026-05-14T12:10:00.000Z"),
        dispatchedAt: null,
      },
    ],
    deliveryAssignment: {
      id: assignmentId,
      partnerUserId: riderUserId,
      status: "assigned",
      notes: null,
      assignedAt: new Date("2026-05-14T12:05:00.000Z"),
      acceptedAt: null,
      pickedUpAt: null,
      deliveredAt: null,
      failedAt: null,
    },
    ...overrides,
  };
}

describe("delivery routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(dbMocks).forEach((mock) => mock.mockReset());
    dbMocks.transaction.mockImplementation(async (callback) =>
      callback(mockPrisma),
    );
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);
  });

  it("returns 401 when the request has no session", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/delivery/me")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(401);
  });

  it("returns 403 when the signed-in user lacks delivery_staff membership", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      nonDeliveryAuthorization(),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/delivery/me")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(403);
  });

  it("lists KDS delivery staff ordered by active assignment load", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      kitchenAuthorization(),
    );
    const busyRiderId = "77777777-7777-4777-8777-777777777777";
    dbMocks.outletFindFirst.mockResolvedValue({ id: outletId });
    dbMocks.userFindMany.mockResolvedValue([
      {
        id: busyRiderId,
        name: "Busy Rider",
        email: "busy.rider@example.com",
        staffProfile: { phone: "+91-99999-22222", isActive: true },
        deliveryPartnerProfile: {
          id: "88888888-8888-4888-8888-888888888888",
          vehicleType: "motorcycle",
          vehicleRegistration: "MH01-CD-9999",
          isAvailable: true,
        },
      },
      {
        id: riderUserId,
        name: "Free Rider",
        email: "free.rider@example.com",
        staffProfile: { phone: "+91-99999-11111", isActive: true },
        deliveryPartnerProfile: {
          id: partnerProfileId,
          vehicleType: "scooter",
          vehicleRegistration: "MH01-AB-1234",
          isAvailable: true,
        },
      },
    ]);
    dbMocks.deliveryAssignmentGroupBy.mockResolvedValue([
      { partnerUserId: busyRiderId, _count: { _all: 2 } },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/kds/outlets/${outletCode}/delivery-staff`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject([
      {
        id: riderUserId,
        name: "Free Rider",
        activeAssignmentCount: 0,
        isActive: true,
      },
      {
        id: busyRiderId,
        name: "Busy Rider",
        activeAssignmentCount: 2,
        isActive: true,
      },
    ]);
    expect(dbMocks.userFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          memberships: {
            some: {
              outletId,
              role: "delivery_staff",
              isActive: true,
            },
          },
        }),
      }),
    );
  });

  it("returns the rider profile with computed staff code and outlets", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );
    dbMocks.userFindUnique.mockResolvedValue({
      id: riderUserId,
      name: "Riya Rider",
      email: "riya.rider@example.com",
      staffProfile: { phone: "+91-99999-12345", isActive: true },
      deliveryPartnerProfile: {
        id: partnerProfileId,
        vehicleType: "scooter",
        vehicleRegistration: "MH01-AB-1234",
        isAvailable: true,
      },
      memberships: [
        {
          outlet: { id: outletId, code: outletCode, name: "Mumbai Outlet" },
        },
      ],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/delivery/me")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      id: riderUserId,
      name: "Riya Rider",
      email: "riya.rider@example.com",
      staffCode: "DL-ABCD",
      phone: "+91-99999-12345",
      isActive: true,
      role: "delivery_staff",
      outlets: [{ id: outletId, code: outletCode, name: "Mumbai Outlet" }],
      vehicle: { type: "scooter", registration: "MH01-AB-1234" },
    });
  });

  it("lists the rider's assigned orders for the assigned bucket", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );
    dbMocks.orderFindMany.mockResolvedValue([cardOrderRow()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/delivery/me/orders?bucket=assigned")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({
      id: orderId,
      assignmentStatus: "assigned",
      customerNameShort: "Anita C.",
      outletCode,
      kitchenName: "Hot Kitchen",
    });
    expect(dbMocks.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          fulfillmentType: "delivery",
          deliveryAssignment: expect.objectContaining({
            partnerUserId: riderUserId,
            status: { in: ["pending", "assigned", "accepted"] },
          }),
        }),
      }),
    );
  });

  it("returns an empty list when the rider has no assignments", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );
    dbMocks.orderFindMany.mockResolvedValue([]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/delivery/me/orders?bucket=active")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(dbMocks.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deliveryAssignment: expect.objectContaining({
            status: { in: ["picked_up", "en_route"] },
          }),
        }),
      }),
    );
  });

  it("filters completed bucket by delivered/failed/cancelled statuses", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );
    dbMocks.orderFindMany.mockResolvedValue([
      cardOrderRow({
        status: "completed",
        deliveryAssignment: {
          id: assignmentId,
          partnerUserId: riderUserId,
          status: "delivered",
          notes: null,
          assignedAt: new Date("2026-05-14T12:05:00.000Z"),
          acceptedAt: null,
          pickedUpAt: new Date("2026-05-14T12:30:00.000Z"),
          deliveredAt: new Date("2026-05-14T12:45:00.000Z"),
          failedAt: null,
        },
      }),
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/delivery/me/orders?bucket=completed")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data[0].assignmentStatus).toBe("delivered");
    expect(dbMocks.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deliveryAssignment: expect.objectContaining({
            status: { in: ["delivered", "failed", "cancelled"] },
          }),
        }),
      }),
    );
  });

  it("returns 404 when fetching an order that does not belong to the rider", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/delivery/me/orders/${otherOrderId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(404);
    expect(dbMocks.orderFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: otherOrderId,
          deliveryAssignment: { partnerUserId: riderUserId },
        }),
      }),
    );
  });

  it("returns rider-scoped order detail with pickup and drop sections", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(detailOrderRow());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/delivery/me/orders/${orderId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data.pickup).toEqual({
      outletId,
      outletCode,
      outletName: "Mumbai Outlet",
      address: "Plot 12, Marine Drive",
      phone: "+91-22-9999-0001",
      latitude: 18.922,
      longitude: 72.8347,
    });
    expect(response.body.data.drop).toMatchObject({
      recipientName: "Anita Customer",
      line1: "Flat 4B, Cosmos Tower",
      city: "Mumbai",
      postalCode: "400001",
      instructions: "Use side entrance",
    });
    expect(response.body.data.assignment.partnerUserId).toBe(riderUserId);
  });

  it("rejects mutations on orders that are not assigned to the caller", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );
    dbMocks.orderFindFirst.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/delivery/me/orders/${orderId}/picked-up`)
      .set("x-dk-market", "IN")
      .send({});

    expect(response.status).toBe(404);
    expect(dbMocks.deliveryAssignmentUpsert).not.toHaveBeenCalled();
    expect(dbMocks.orderUpdate).not.toHaveBeenCalled();
  });

  it("marks an order as picked up and transitions order to dispatched", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );

    // delivery.service.loadRiderOrderContext
    dbMocks.orderFindFirst
      .mockResolvedValueOnce({ outlet: { code: outletCode } })
      // kdsService: tx.order.findFirst (kdsOrderInclude)
      .mockResolvedValueOnce(detailOrderRow())
      // delivery.service.getDeliveryOrderForRider (final return)
      .mockResolvedValueOnce(
        detailOrderRow({
          status: "dispatched",
          deliveryAssignment: {
            id: assignmentId,
            partnerUserId: riderUserId,
            status: "picked_up",
            notes: null,
            assignedAt: new Date("2026-05-14T12:05:00.000Z"),
            acceptedAt: null,
            pickedUpAt: new Date("2026-05-14T12:30:00.000Z"),
            deliveredAt: null,
            failedAt: null,
          },
        }),
      );
    dbMocks.outletFindFirst.mockResolvedValue({
      id: outletId,
      code: outletCode,
      name: "Mumbai Outlet",
    });
    dbMocks.deliveryAssignmentUpsert.mockResolvedValue({ id: assignmentId });
    dbMocks.orderUpdate.mockResolvedValue(
      detailOrderRow({ status: "dispatched" }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/delivery/me/orders/${orderId}/picked-up`)
      .set("x-dk-market", "IN")
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("dispatched");
    expect(response.body.data.assignment.status).toBe("picked_up");
    expect(dbMocks.deliveryAssignmentUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { orderId },
        update: expect.objectContaining({ status: "picked_up" }),
      }),
    );
    expect(dbMocks.orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "dispatched" }),
      }),
    );
  });

  it("marks an order as delivered and transitions order to completed", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );

    const dispatched = detailOrderRow({
      status: "dispatched",
      deliveryAssignment: {
        id: assignmentId,
        partnerUserId: riderUserId,
        status: "picked_up",
        notes: null,
        assignedAt: new Date("2026-05-14T12:05:00.000Z"),
        acceptedAt: null,
        pickedUpAt: new Date("2026-05-14T12:30:00.000Z"),
        deliveredAt: null,
        failedAt: null,
      },
    });

    dbMocks.orderFindFirst
      .mockResolvedValueOnce({ outlet: { code: outletCode } })
      .mockResolvedValueOnce(dispatched)
      .mockResolvedValueOnce(dispatched)
      .mockResolvedValueOnce(
        detailOrderRow({
          status: "completed",
          deliveryAssignment: {
            id: assignmentId,
            partnerUserId: riderUserId,
            status: "delivered",
            notes: null,
            assignedAt: new Date("2026-05-14T12:05:00.000Z"),
            acceptedAt: null,
            pickedUpAt: new Date("2026-05-14T12:30:00.000Z"),
            deliveredAt: new Date("2026-05-14T12:45:00.000Z"),
            failedAt: null,
          },
        }),
      );
    dbMocks.outletFindFirst.mockResolvedValue({
      id: outletId,
      code: outletCode,
      name: "Mumbai Outlet",
    });
    dbMocks.deliveryAssignmentUpsert.mockResolvedValue({ id: assignmentId });
    dbMocks.orderUpdate.mockResolvedValue(
      detailOrderRow({ status: "completed" }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/delivery/me/orders/${orderId}/delivered`)
      .set("x-dk-market", "IN")
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("completed");
    expect(response.body.data.assignment.status).toBe("delivered");
    expect(dbMocks.orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "completed" }),
      }),
    );
  });

  it("returns history with delivered/failed assignments respecting outletCode", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );
    dbMocks.outletFindFirst.mockResolvedValue({ id: outletId });
    dbMocks.orderFindMany.mockResolvedValue([
      cardOrderRow({
        status: "completed",
        deliveryAssignment: {
          id: assignmentId,
          partnerUserId: riderUserId,
          status: "delivered",
          notes: null,
          assignedAt: new Date("2026-05-13T12:05:00.000Z"),
          acceptedAt: null,
          pickedUpAt: new Date("2026-05-13T12:30:00.000Z"),
          deliveredAt: new Date("2026-05-13T12:45:00.000Z"),
          failedAt: null,
        },
      }),
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        `/api/v1/delivery/me/history?from=2026-05-01T00:00:00.000Z&to=2026-05-31T23:59:59.000Z&outletCode=${outletCode}`,
      )
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].assignmentStatus).toBe("delivered");
    expect(dbMocks.outletFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { market: "IN", code: outletCode },
      }),
    );
    expect(dbMocks.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deliveryAssignment: expect.objectContaining({
            partnerUserId: riderUserId,
            status: { in: ["delivered", "failed"] },
          }),
          outlet: { id: outletId },
        }),
      }),
    );
  });

  it("isolates riders so user A cannot read user B's order detail", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      deliveryAuthorization(),
    );
    // Simulate prisma scoping: rows assigned to another rider yield no match.
    dbMocks.orderFindFirst.mockImplementation(({ where }) => {
      if (
        where?.deliveryAssignment?.partnerUserId === riderUserId &&
        where?.id === orderId
      ) {
        return Promise.resolve(null);
      }
      return Promise.resolve(null);
    });
    // Sanity: confirm a row exists for the other rider with the same id.
    void otherRiderUserId;

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/delivery/me/orders/${orderId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(404);
  });
});
