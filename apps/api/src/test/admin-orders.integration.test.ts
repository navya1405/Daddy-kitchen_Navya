import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const ordersServiceMocks = vi.hoisted(() => ({
  listAdminOrders: vi.fn(),
  getAdminOrderDetail: vi.fn(),
  cancelAdminOrder: vi.fn(),
  assignAdminOrderDelivery: vi.fn(),
  listAdminOrderDeliveryPartners: vi.fn(),
  exportAdminOrdersCsv: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/orders/orders.service.js", () => ({
  listAdminOrders: ordersServiceMocks.listAdminOrders,
  getAdminOrderDetail: ordersServiceMocks.getAdminOrderDetail,
  cancelAdminOrder: ordersServiceMocks.cancelAdminOrder,
  assignAdminOrderDelivery: ordersServiceMocks.assignAdminOrderDelivery,
  listAdminOrderDeliveryPartners:
    ordersServiceMocks.listAdminOrderDeliveryPartners,
  exportAdminOrdersCsv: ordersServiceMocks.exportAdminOrdersCsv,
}));

const ORDER_ID = "11111111-1111-4111-8111-111111111111";
const PARTNER_ID = "22222222-2222-4222-8222-222222222222";

describe("admin orders routes", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const listResult = {
    currencyCode: "GBP",
    page: 1,
    pageSize: 20,
    total: 1,
    totalPages: 1,
    counts: { all: 1, live: 1, scheduled: 0, completed: 0, cancelled: 0 },
    orders: [
      {
        id: ORDER_ID,
        publicId: "ckpublicid000001",
        displayReference: "#000001",
        status: "placed",
        fulfillmentType: "delivery",
        timing: "instant",
        customerName: "Ada Lovelace",
        customerPhone: "+440000000000",
        itemCount: 2,
        brandNames: ["Grill"],
        currencyCode: "GBP",
        totalMinor: 2400,
        paidMinor: 0,
        balanceDueMinor: 2400,
        placedAt: "2026-06-21T10:00:00.000Z",
        scheduledFor: null,
      },
    ],
  };

  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(ordersServiceMocks).forEach((mock) => mock.mockReset());
    authorizationMocks.readAuthorizationContext.mockResolvedValue(authorization);
  });

  it("lists orders with the parsed query defaults", async () => {
    ordersServiceMocks.listAdminOrders.mockResolvedValue(listResult);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/orders")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: listResult });
    expect(ordersServiceMocks.listAdminOrders).toHaveBeenCalledWith(
      authorization,
      "UK",
      { status: "all", page: 1, pageSize: 20 },
    );
  });

  it("forwards status, search, and pagination filters", async () => {
    ordersServiceMocks.listAdminOrders.mockResolvedValue(listResult);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/orders?status=live&search=ada&page=2&pageSize=10")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(ordersServiceMocks.listAdminOrders).toHaveBeenCalledWith(
      authorization,
      "UK",
      { status: "live", search: "ada", page: 2, pageSize: 10 },
    );
  });

  it("rejects an unknown status filter", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/orders?status=banana")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(ordersServiceMocks.listAdminOrders).not.toHaveBeenCalled();
  });

  it("returns order detail", async () => {
    ordersServiceMocks.getAdminOrderDetail.mockResolvedValue({ id: ORDER_ID });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/admin/orders/${ORDER_ID}`)
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { id: ORDER_ID } });
    expect(ordersServiceMocks.getAdminOrderDetail).toHaveBeenCalledWith(
      authorization,
      "UK",
      ORDER_ID,
    );
  });

  it("rejects a non-uuid order id", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/orders/not-a-uuid")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(ordersServiceMocks.getAdminOrderDetail).not.toHaveBeenCalled();
  });

  it("cancels an order with a reason", async () => {
    ordersServiceMocks.cancelAdminOrder.mockResolvedValue({
      id: ORDER_ID,
      status: "cancelled",
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/orders/${ORDER_ID}/cancel`)
      .set("x-dk-market", "UK")
      .send({ reason: "Customer requested cancellation" });

    expect(response.status).toBe(200);
    expect(ordersServiceMocks.cancelAdminOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        market: "UK",
        orderId: ORDER_ID,
        body: { reason: "Customer requested cancellation" },
      }),
    );
  });

  it("rejects a cancel without a reason", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/orders/${ORDER_ID}/cancel`)
      .set("x-dk-market", "UK")
      .send({});

    expect(response.status).toBe(422);
    expect(ordersServiceMocks.cancelAdminOrder).not.toHaveBeenCalled();
  });

  it("assigns a delivery partner", async () => {
    ordersServiceMocks.assignAdminOrderDelivery.mockResolvedValue({
      id: ORDER_ID,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/orders/${ORDER_ID}/assign-delivery`)
      .set("x-dk-market", "UK")
      .send({ partnerUserId: PARTNER_ID });

    expect(response.status).toBe(200);
    expect(ordersServiceMocks.assignAdminOrderDelivery).toHaveBeenCalledWith(
      expect.objectContaining({
        market: "UK",
        orderId: ORDER_ID,
        body: { partnerUserId: PARTNER_ID },
      }),
    );
  });

  it("rejects assign-delivery without a partner", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/admin/orders/${ORDER_ID}/assign-delivery`)
      .set("x-dk-market", "UK")
      .send({});

    expect(response.status).toBe(422);
    expect(ordersServiceMocks.assignAdminOrderDelivery).not.toHaveBeenCalled();
  });

  it("lists delivery partners", async () => {
    ordersServiceMocks.listAdminOrderDeliveryPartners.mockResolvedValue([]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/orders/delivery-partners")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [] });
    expect(
      ordersServiceMocks.listAdminOrderDeliveryPartners,
    ).toHaveBeenCalledWith(authorization, "UK");
  });

  it("exports orders as CSV", async () => {
    ordersServiceMocks.exportAdminOrdersCsv.mockResolvedValue(
      "Reference\n#000001",
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/orders/export")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain(
      "orders-export.csv",
    );
    expect(response.text).toContain("#000001");
    expect(ordersServiceMocks.exportAdminOrdersCsv).toHaveBeenCalledWith(
      authorization,
      "UK",
      { status: "all" },
    );
  });

  it("returns 401 for unauthenticated requests", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/admin/orders");

    expect(response.status).toBe(401);
    expect(ordersServiceMocks.listAdminOrders).not.toHaveBeenCalled();
  });

  it("returns 403 when the signed-in user lacks admin access", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        hasAdminAccess: false,
        hasSuperAdminAccess: false,
        isGlobalSuperAdmin: false,
        memberships: [],
        accessibleOutlets: [],
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/admin/orders");

    expect(response.status).toBe(403);
    expect(ordersServiceMocks.listAdminOrders).not.toHaveBeenCalled();
  });
});
