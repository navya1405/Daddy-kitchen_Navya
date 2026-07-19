import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const notificationMocks = vi.hoisted(() => ({
  notifyDeliveryDriverAssigned: vi.fn(),
  notifyDeliveryStatusChanged: vi.fn(),
  notifyOrderStatusChanged: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  outletFindFirst: vi.fn(),
  orderFindMany: vi.fn(),
  orderFindFirst: vi.fn(),
  orderUpdate: vi.fn(),
  orderUpdateMany: vi.fn(),
  orderItemUpdate: vi.fn(),
  orderStatusLogCreate: vi.fn(),
  preOrderUpdate: vi.fn(),
  paymentCreate: vi.fn(),
  refundCreate: vi.fn(),
  deliveryAssignmentUpsert: vi.fn(),
  transaction: vi.fn(async (callback: (tx: unknown) => unknown) =>
    callback(mockPrisma),
  ),
}));

const mockPrisma = vi.hoisted(() => ({
  outlet: { findFirst: dbMocks.outletFindFirst },
  order: {
    findMany: dbMocks.orderFindMany,
    findFirst: dbMocks.orderFindFirst,
    update: dbMocks.orderUpdate,
    updateMany: dbMocks.orderUpdateMany,
  },
  orderItem: { update: dbMocks.orderItemUpdate },
  orderStatusLog: { create: dbMocks.orderStatusLogCreate },
  preOrder: { update: dbMocks.preOrderUpdate },
  payment: { create: dbMocks.paymentCreate },
  refund: { create: dbMocks.refundCreate },
  deliveryAssignment: { upsert: dbMocks.deliveryAssignmentUpsert },
  $transaction: dbMocks.transaction,
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/notifications/notification-events.js", () => ({
  notifyDeliveryDriverAssigned: notificationMocks.notifyDeliveryDriverAssigned,
  notifyDeliveryStatusChanged: notificationMocks.notifyDeliveryStatusChanged,
  notifyOrderStatusChanged: notificationMocks.notifyOrderStatusChanged,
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

const outletId = "33333333-3333-4333-8333-333333333333";
const orderId = "99999999-9999-4999-8999-999999999999";
const deliveryOrderId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const itemId = "77777777-7777-4777-8777-777777777777";

const outlet = {
  id: outletId,
  code: "VIZAG-01",
  name: "Vizag Outlet",
};

function staffAuthorization(
  role: "kitchen_staff" | "counter_staff" | "delivery_staff",
  outletCode = outlet.code,
) {
  return {
    user: {
      id: "44444444-4444-4444-8444-444444444444",
      name: "Ops Staff",
      email: "ops@example.com",
    },
    memberships: [
      {
        id: "55555555-5555-4555-8555-555555555555",
        role,
        outletId,
        outletCode,
        outletName: outlet.name,
        outletCity: "Visakhapatnam",
      },
    ],
    accessibleOutlets: [],
    hasAdminAccess: false,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  };
}

function preOrderAt(date: Date) {
  return {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    mode: "pay_later",
    fulfillmentDate: date,
    advanceDueMinor: 0,
    amendmentCutoffAt: null,
    reconfirmedAt: null,
    cancelledAt: null,
  };
}

function orderRow(overrides: Record<string, unknown> = {}) {
  return {
    id: orderId,
    publicId: "ord_public_123",
    market: "IN",
    status: "placed",
    fulfillmentType: "pickup",
    currencyCode: "INR",
    customerName: "Guest Customer",
    customerEmail: "guest@example.com",
    customerPhone: "+919999999999",
    customerNote: null,
    addressLine1: null,
    addressLine2: null,
    city: "Visakhapatnam",
    postalCode: null,
    deliveryInstructions: null,
    scheduledFor: null,
    placedAt: new Date("2026-05-14T12:00:00.000Z"),
    confirmedAt: null,
    readyAt: null,
    completedAt: null,
    cancelledAt: null,
    paidMinor: 0,
    balanceDueMinor: 4080,
    totalMinor: 4080,
    outlet,
    items: [
      {
        id: itemId,
        menuItemId: "66666666-6666-4666-8666-666666666666",
        quantity: 2,
        itemName: "Paneer 65 Skewers",
        note: "Extra spicy",
        categoryId: "88888888-8888-4888-8888-888888888888",
        categoryName: "Street Bites",
        kitchen: {
          id: "55555555-5555-4555-8555-555555555555",
          name: "Hot Kitchen",
        },
        status: "pending",
        preparedAt: null,
        readyAt: null,
        dispatchedAt: null,
      },
    ],
    payments: [
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        type: "full",
        status: "pending",
        gateway: "pay_at_pickup",
        amountMinor: 4080,
        currencyCode: "INR",
        paidAt: null,
        createdAt: new Date("2026-05-14T12:00:01.000Z"),
        refunds: [],
      },
    ],
    preOrder: null,
    deliveryAssignment: null,
    statusLogs: [
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
        status: "placed",
        note: "Guest order placed.",
        metadata: { source: "guest_checkout" },
        createdAt: new Date("2026-05-14T12:00:00.000Z"),
      },
    ],
    ...overrides,
  };
}

describe("KDS routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      staffAuthorization("kitchen_staff"),
    );
    Object.values(dbMocks).forEach((mock) => mock.mockReset());
    Object.values(notificationMocks).forEach((mock) => mock.mockReset());
    dbMocks.transaction.mockImplementation(async (callback) =>
      callback(mockPrisma),
    );
    dbMocks.outletFindFirst.mockResolvedValue(outlet);
    dbMocks.orderUpdateMany.mockResolvedValue({ count: 1 });
  });

  it("returns 401 when KDS request has no session", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/kds/outlets/VIZAG-01/kitchen/incoming")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(401);
    expect(dbMocks.orderFindMany).not.toHaveBeenCalled();
  });

  it("returns 403 when staff role does not match the station", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      staffAuthorization("counter_staff"),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/kds/outlets/VIZAG-01/kitchen/incoming")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(403);
    expect(dbMocks.orderFindMany).not.toHaveBeenCalled();
  });

  it("returns 403 when staff belongs to another outlet", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      staffAuthorization("kitchen_staff", "OTHER-01"),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/kds/outlets/VIZAG-01/kitchen/incoming")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(403);
    expect(dbMocks.orderFindMany).not.toHaveBeenCalled();
  });

  it("returns 403 when delivery staff calls KDS delivery status route", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      staffAuthorization("delivery_staff"),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(
        `/api/v1/kds/outlets/VIZAG-01/orders/${deliveryOrderId}/delivery-status`,
      )
      .set("x-dk-market", "IN")
      .send({ status: "picked_up" });

    expect(response.status).toBe(403);
    expect(dbMocks.orderFindFirst).not.toHaveBeenCalled();
    expect(dbMocks.deliveryAssignmentUpsert).not.toHaveBeenCalled();
  });

  it("lists incoming instant orders and pre-orders inside the due window", async () => {
    const dueSoon = new Date(Date.now() + 10 * 60 * 1000);
    const future = new Date(Date.now() + 60 * 60 * 1000);
    dbMocks.orderFindMany.mockResolvedValue([
      orderRow({
        id: "11111111-1111-4111-8111-111111111111",
        publicId: "instant",
      }),
      orderRow({
        id: "22222222-2222-4222-8222-222222222222",
        publicId: "due-soon",
        scheduledFor: dueSoon,
        preOrder: preOrderAt(dueSoon),
      }),
      orderRow({
        id: "44444444-4444-4444-8444-444444444444",
        publicId: "future",
        scheduledFor: future,
        preOrder: preOrderAt(future),
      }),
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/kds/outlets/VIZAG-01/kitchen/incoming")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(
      response.body.data.orders.map(
        (order: { publicId: string }) => order.publicId,
      ),
    ).toEqual(["instant", "due-soon"]);
    expect(response.body.data.orders[1].preorderState).toBe("due_soon");
  });

  it("shows all pre-orders in the kitchen preorders view with state labels", async () => {
    const dueSoon = new Date(Date.now() + 10 * 60 * 1000);
    const future = new Date(Date.now() + 60 * 60 * 1000);
    dbMocks.orderFindMany.mockResolvedValue([
      orderRow({
        id: "22222222-2222-4222-8222-222222222222",
        publicId: "due-soon",
        scheduledFor: dueSoon,
        preOrder: preOrderAt(dueSoon),
      }),
      orderRow({
        id: "44444444-4444-4444-8444-444444444444",
        publicId: "future",
        scheduledFor: future,
        preOrder: preOrderAt(future),
      }),
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/kds/outlets/VIZAG-01/kitchen/preorders")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(
      response.body.data.orders.map(
        (order: { preorderState: string }) => order.preorderState,
      ),
    ).toEqual(["due_soon", "scheduled"]);
  });

  it("loads order detail without matching the generic list route", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(orderRow());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/kds/outlets/VIZAG-01/orders/${orderId}`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(orderId);
    expect(dbMocks.orderFindMany).not.toHaveBeenCalled();
  });

  it("accepts a placed order and writes an order status log", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(orderRow());
    dbMocks.orderUpdate.mockResolvedValue(
      orderRow({
        status: "confirmed",
        confirmedAt: new Date("2026-05-14T12:05:00.000Z"),
        statusLogs: [
          ...orderRow().statusLogs,
          {
            id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
            status: "confirmed",
            note: "Order accepted.",
            metadata: {
              source: "kds",
              action: "accept",
              previousStatus: "placed",
            },
            createdAt: new Date("2026-05-14T12:05:00.000Z"),
          },
        ],
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/kds/outlets/VIZAG-01/orders/${orderId}/accept`)
      .set("x-dk-market", "IN")
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("confirmed");
    expect(dbMocks.orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "confirmed",
          statusLogs: expect.objectContaining({
            create: expect.objectContaining({
              status: "confirmed",
              metadata: expect.objectContaining({
                action: "accept",
                previousStatus: "placed",
              }),
            }),
          }),
        }),
      }),
    );
  });

  it("rejects invalid order status transitions", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(orderRow());

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/kds/outlets/VIZAG-01/orders/${orderId}/status`)
      .set("x-dk-market", "IN")
      .send({ status: "ready" });

    expect(response.status).toBe(409);
    expect(dbMocks.orderUpdate).not.toHaveBeenCalled();
  });

  it("cancels a paid order from KDS and queues refund requests", async () => {
    dbMocks.orderFindFirst
      .mockResolvedValueOnce(
        orderRow({
          paidMinor: 4080,
          balanceDueMinor: 0,
          payments: [
            {
              id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
              type: "full",
              status: "completed",
              gateway: "stripe",
              amountMinor: 4080,
              currencyCode: "INR",
              paidAt: new Date("2026-05-14T12:00:02.000Z"),
              createdAt: new Date("2026-05-14T12:00:01.000Z"),
              refunds: [{ status: "completed", amountMinor: 1000 }],
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        orderRow({
          status: "cancelled",
          cancelledAt: new Date("2026-05-14T12:05:00.000Z"),
          paidMinor: 4080,
          balanceDueMinor: 0,
        }),
      );
    dbMocks.refundCreate.mockResolvedValue({ id: "refund-1" });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/kds/outlets/VIZAG-01/orders/${orderId}/cancel`)
      .set("x-dk-market", "IN")
      .send({ reason: "Kitchen cannot fulfil order.", station: "kitchen" });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("cancelled");
    expect(dbMocks.orderUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: orderId,
          status: "placed",
        }),
        data: expect.objectContaining({
          status: "cancelled",
        }),
      }),
    );
    expect(dbMocks.orderStatusLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          note: "Kitchen cannot fulfil order.",
          metadata: expect.objectContaining({
            source: "kds",
            action: "cancel",
            previousStatus: "placed",
          }),
        }),
      }),
    );
    expect(dbMocks.refundCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        orderId,
        paymentId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        status: "pending",
        amountMinor: 3080,
        reason: "Kitchen cannot fulfil order.",
        metadata: { source: "kds" },
      }),
    });
  });

  it("only exposes ready pickup orders in the counter ready view", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      staffAuthorization("counter_staff"),
    );
    dbMocks.orderFindMany.mockResolvedValue([
      orderRow({
        status: "ready",
        readyAt: new Date("2026-05-14T12:10:00.000Z"),
      }),
      orderRow({
        id: deliveryOrderId,
        publicId: "delivery_ready",
        status: "ready",
        fulfillmentType: "delivery",
        readyAt: new Date("2026-05-14T12:10:00.000Z"),
      }),
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/kds/outlets/VIZAG-01/counter/ready")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data.orders).toHaveLength(1);
    expect(response.body.data.orders[0].fulfillmentType).toBe("pickup");
  });

  it("requests only ready orders for the kitchen ready handoff view", async () => {
    dbMocks.orderFindMany.mockResolvedValue([
      orderRow({
        status: "ready",
        readyAt: new Date("2026-05-14T12:10:00.000Z"),
      }),
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/kds/outlets/VIZAG-01/kitchen/ready")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data.orders).toHaveLength(1);
    expect(dbMocks.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: { in: ["ready"] } }),
      }),
    );
  });

  it("collects balance and updates paid and due totals", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      staffAuthorization("counter_staff"),
    );
    dbMocks.orderFindFirst.mockResolvedValue(orderRow());
    dbMocks.paymentCreate.mockResolvedValue({ id: "payment-2" });
    dbMocks.orderUpdate.mockResolvedValue(
      orderRow({ paidMinor: 4080, balanceDueMinor: 0 }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/kds/outlets/VIZAG-01/orders/${orderId}/collect-balance`)
      .set("x-dk-market", "IN")
      .send({ amountMinor: 4080, method: "cash" });

    expect(response.status).toBe(200);
    expect(response.body.data.payment).toEqual({
      paidMinor: 4080,
      balanceDueMinor: 0,
      totalMinor: 4080,
      paidInFull: true,
    });
    expect(dbMocks.paymentCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "completed",
          amountMinor: 4080,
        }),
      }),
    );
    expect(dbMocks.orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          paidMinor: { increment: 4080 },
          balanceDueMinor: { decrement: 4080 },
        }),
      }),
    );
  });

  it("prevents pickup handover while balance is due", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      staffAuthorization("counter_staff"),
    );
    dbMocks.orderFindFirst.mockResolvedValue(
      orderRow({
        status: "ready",
        readyAt: new Date("2026-05-14T12:10:00.000Z"),
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/kds/outlets/VIZAG-01/orders/${orderId}/handover`)
      .set("x-dk-market", "IN")
      .send({});

    expect(response.status).toBe(409);
    expect(dbMocks.orderUpdate).not.toHaveBeenCalled();
  });

  it("creates or updates delivery assignment for delivery orders", async () => {
    dbMocks.orderFindFirst
      .mockResolvedValueOnce(
        orderRow({
          id: deliveryOrderId,
          status: "ready",
          fulfillmentType: "delivery",
          readyAt: new Date("2026-05-14T12:10:00.000Z"),
        }),
      )
      .mockResolvedValueOnce(
        orderRow({
          id: deliveryOrderId,
          status: "ready",
          fulfillmentType: "delivery",
          readyAt: new Date("2026-05-14T12:10:00.000Z"),
          deliveryAssignment: {
            id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
            partnerUserId: null,
            status: "pending",
            notes: "Assign soon",
            assignedAt: null,
            acceptedAt: null,
            pickedUpAt: null,
            deliveredAt: null,
            failedAt: null,
          },
        }),
      );
    dbMocks.deliveryAssignmentUpsert.mockResolvedValue({
      id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(
        `/api/v1/kds/outlets/VIZAG-01/orders/${deliveryOrderId}/delivery-assignment`,
      )
      .set("x-dk-market", "IN")
      .send({ notes: "Assign soon" });

    expect(response.status).toBe(200);
    expect(response.body.data.deliveryAssignment.status).toBe("pending");
    expect(dbMocks.deliveryAssignmentUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { orderId: deliveryOrderId },
        create: expect.objectContaining({
          order: { connect: { id: deliveryOrderId } },
          outlet: { connect: { id: outletId } },
        }),
      }),
    );
  });

  it("notifies the assigned delivery driver", async () => {
    const partnerUserId = "55555555-5555-4555-8555-555555555555";
    dbMocks.orderFindFirst
      .mockResolvedValueOnce(
        orderRow({
          id: deliveryOrderId,
          status: "ready",
          fulfillmentType: "delivery",
          readyAt: new Date("2026-05-14T12:10:00.000Z"),
        }),
      )
      .mockResolvedValueOnce(
        orderRow({
          id: deliveryOrderId,
          status: "ready",
          fulfillmentType: "delivery",
          readyAt: new Date("2026-05-14T12:10:00.000Z"),
          deliveryAssignment: {
            id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
            partnerUserId,
            status: "assigned",
            notes: "Take this run",
            assignedAt: new Date("2026-05-14T12:11:00.000Z"),
            acceptedAt: null,
            pickedUpAt: null,
            deliveredAt: null,
            failedAt: null,
          },
        }),
      );
    dbMocks.deliveryAssignmentUpsert.mockResolvedValue({
      id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
      partnerUserId,
      status: "assigned",
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(
        `/api/v1/kds/outlets/VIZAG-01/orders/${deliveryOrderId}/delivery-assignment`,
      )
      .set("x-dk-market", "IN")
      .send({ partnerUserId, notes: "Take this run" });

    expect(response.status).toBe(200);
    expect(response.body.data.deliveryAssignment.status).toBe("assigned");
    expect(notificationMocks.notifyDeliveryStatusChanged).toHaveBeenCalledWith({
      market: "IN",
      orderId: deliveryOrderId,
      status: "assigned",
    });
    expect(notificationMocks.notifyDeliveryDriverAssigned).toHaveBeenCalledWith({
      market: "IN",
      orderId: deliveryOrderId,
      partnerUserId,
    });
  });

  it("moves delivery orders from ready to dispatched when picked up", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(
      orderRow({
        id: deliveryOrderId,
        status: "ready",
        fulfillmentType: "delivery",
        readyAt: new Date("2026-05-14T12:10:00.000Z"),
      }),
    );
    dbMocks.deliveryAssignmentUpsert.mockResolvedValue({
      id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
    });
    dbMocks.orderUpdate.mockResolvedValue(
      orderRow({
        id: deliveryOrderId,
        status: "dispatched",
        fulfillmentType: "delivery",
        readyAt: new Date("2026-05-14T12:10:00.000Z"),
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(
        `/api/v1/kds/outlets/VIZAG-01/orders/${deliveryOrderId}/delivery-status`,
      )
      .set("x-dk-market", "IN")
      .send({ status: "picked_up" });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("dispatched");
    expect(dbMocks.orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "dispatched" }),
      }),
    );
  });

  it("moves dispatched delivery orders directly to completed when delivered", async () => {
    dbMocks.orderFindFirst.mockResolvedValue(
      orderRow({
        id: deliveryOrderId,
        status: "dispatched",
        fulfillmentType: "delivery",
        readyAt: new Date("2026-05-14T12:10:00.000Z"),
      }),
    );
    dbMocks.deliveryAssignmentUpsert.mockResolvedValue({
      id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
    });
    dbMocks.orderUpdate.mockResolvedValue(
      orderRow({
        id: deliveryOrderId,
        status: "completed",
        fulfillmentType: "delivery",
        readyAt: new Date("2026-05-14T12:10:00.000Z"),
        completedAt: new Date("2026-05-14T12:30:00.000Z"),
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(
        `/api/v1/kds/outlets/VIZAG-01/orders/${deliveryOrderId}/delivery-status`,
      )
      .set("x-dk-market", "IN")
      .send({ status: "completed" });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("completed");
    expect(dbMocks.orderUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "completed" }),
      }),
    );
  });
});
