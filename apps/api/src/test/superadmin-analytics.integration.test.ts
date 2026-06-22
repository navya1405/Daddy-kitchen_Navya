import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
  getSuperAdminAnalyticsKpis: vi.fn(),
  getSuperAdminAnalyticsRevenueByRestaurant: vi.fn(),
  getSuperAdminAnalyticsOrdersByKitchen: vi.fn(),
  getSuperAdminAnalyticsBrandPerformance: vi.fn(),
  getSuperAdminAnalyticsStoreCards: vi.fn(),
  getSuperAdminAnalyticsStoreDetail: vi.fn(),
  exportSuperAdminAnalyticsStoreCsv: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/superadmin/analytics/analytics.service.js", () => ({
  getSuperAdminAnalyticsKpis: serviceMocks.getSuperAdminAnalyticsKpis,
  getSuperAdminAnalyticsRevenueByRestaurant:
    serviceMocks.getSuperAdminAnalyticsRevenueByRestaurant,
  getSuperAdminAnalyticsOrdersByKitchen:
    serviceMocks.getSuperAdminAnalyticsOrdersByKitchen,
  getSuperAdminAnalyticsBrandPerformance:
    serviceMocks.getSuperAdminAnalyticsBrandPerformance,
  getSuperAdminAnalyticsStoreCards: serviceMocks.getSuperAdminAnalyticsStoreCards,
  getSuperAdminAnalyticsStoreDetail:
    serviceMocks.getSuperAdminAnalyticsStoreDetail,
  exportSuperAdminAnalyticsStoreCsv:
    serviceMocks.exportSuperAdminAnalyticsStoreCsv,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_ctx: unknown, callback: () => unknown) => callback(),
  runWithPrismaUser: (_user: unknown, callback: () => unknown) => callback(),
  prisma: {},
  Prisma: { DbNull: Symbol("DbNull") },
}));

const superAdmin = createAuthorizationContext({
  hasAdminAccess: true,
  hasSuperAdminAccess: true,
  isGlobalSuperAdmin: true,
});

const outletAdmin = createAuthorizationContext({
  hasAdminAccess: true,
  hasSuperAdminAccess: false,
  isGlobalSuperAdmin: false,
});

const OUTLET_ID = "33333333-3333-4333-8333-333333333333";

describe("superadmin analytics routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(serviceMocks).forEach((mock) => mock.mockReset());
    authorizationMocks.readAuthorizationContext.mockResolvedValue(superAdmin);
  });

  it("rejects users without super admin access", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(outletAdmin);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/superadmin/analytics/kpis",
    );

    expect(response.status).toBe(403);
    expect(serviceMocks.getSuperAdminAnalyticsKpis).not.toHaveBeenCalled();
  });

  it("returns KPIs scoped to the request market with the default range", async () => {
    const payload = {
      currencyCode: "INR",
      resolvedRange: { range: "30d", from: "2026-05-23", to: "2026-06-21" },
      revenueMinor: 9800000,
      itemsRevenueMinor: 9200000,
      additionalChargesMinor: 600000,
      totalOrders: 120,
      activeCustomers: 90,
      nps: 42,
      npsResponses: 200,
      averageRating: 4.5,
    };
    serviceMocks.getSuperAdminAnalyticsKpis.mockResolvedValue(payload);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/analytics/kpis")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: payload });
    expect(serviceMocks.getSuperAdminAnalyticsKpis).toHaveBeenCalledWith("IN", {
      range: "30d",
    });
  });

  it("passes the validated range through to the service", async () => {
    serviceMocks.getSuperAdminAnalyticsRevenueByRestaurant.mockResolvedValue({
      currencyCode: "GBP",
      resolvedRange: { range: "7d", from: "2026-06-15", to: "2026-06-21" },
      totalRevenueMinor: 0,
      restaurants: [],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/analytics/revenue-by-restaurant?range=7d")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(
      serviceMocks.getSuperAdminAnalyticsRevenueByRestaurant,
    ).toHaveBeenCalledWith("UK", { range: "7d" });
  });

  it("rejects a custom range missing its bounds", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/analytics/kpis?range=custom")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(serviceMocks.getSuperAdminAnalyticsKpis).not.toHaveBeenCalled();
  });

  it("returns the store drill-down for a valid outlet id", async () => {
    const payload = {
      outlet: {
        id: OUTLET_ID,
        name: "Canary Wharf",
        location: "London",
        status: "active",
        currencyCode: "GBP",
      },
      resolvedRange: { range: "30d", from: "2026-05-23", to: "2026-06-21" },
      kpis: {
        revenueMinor: 4800000,
        itemsRevenueMinor: 4500000,
        additionalChargesMinor: 300000,
        totalOrders: 100,
        avgOrderMinor: 48000,
        rating: 4.6,
        reviewCount: 80,
        newCustomers: 40,
        repeatCustomers: 35,
        nps: 50,
      },
      kitchenRevenue: [],
      fulfilmentMix: [],
      ratingHistogram: [],
      topItems: [],
      kitchenRatings: [],
      trend: [],
    };
    serviceMocks.getSuperAdminAnalyticsStoreDetail.mockResolvedValue(payload);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/superadmin/analytics/stores/${OUTLET_ID}`)
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: payload });
    expect(serviceMocks.getSuperAdminAnalyticsStoreDetail).toHaveBeenCalledWith(
      "UK",
      OUTLET_ID,
      { range: "30d" },
    );
  });

  it("rejects a store drill-down with a non-uuid outlet id", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/analytics/stores/not-a-uuid")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(
      serviceMocks.getSuperAdminAnalyticsStoreDetail,
    ).not.toHaveBeenCalled();
  });

  it("exports a store's CSV with download headers", async () => {
    serviceMocks.exportSuperAdminAnalyticsStoreCsv.mockResolvedValue(
      "Item,Brand\nMargherita,Pizza Co",
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(`/api/v1/superadmin/analytics/stores/${OUTLET_ID}/export?range=7d`)
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain(".csv");
    expect(response.text).toContain("Margherita");
    expect(
      serviceMocks.exportSuperAdminAnalyticsStoreCsv,
    ).toHaveBeenCalledWith("UK", OUTLET_ID, { range: "7d" });
  });
});
