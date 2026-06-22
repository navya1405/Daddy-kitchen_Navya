import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
  getSuperAdminDashboardKpis: vi.fn(),
  getSuperAdminDashboardTopLocations: vi.fn(),
  getSuperAdminDashboardAlerts: vi.fn(),
  getSuperAdminDashboardRevenueTrend: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/superadmin/dashboard/dashboard.service.js", () => ({
  getSuperAdminDashboardKpis: serviceMocks.getSuperAdminDashboardKpis,
  getSuperAdminDashboardTopLocations:
    serviceMocks.getSuperAdminDashboardTopLocations,
  getSuperAdminDashboardAlerts: serviceMocks.getSuperAdminDashboardAlerts,
  getSuperAdminDashboardRevenueTrend:
    serviceMocks.getSuperAdminDashboardRevenueTrend,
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

const kpis = {
  currencyCode: "INR",
  revenueMinor: 9800000,
  totalOrders: 120,
  activeRestaurants: 3,
  activeUsers: 540,
  averageRating: 4.6,
  reviewCount: 320,
};

describe("superadmin dashboard routes", () => {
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
      "/api/v1/superadmin/dashboard/kpis",
    );

    expect(response.status).toBe(403);
    expect(serviceMocks.getSuperAdminDashboardKpis).not.toHaveBeenCalled();
  });

  it("returns KPIs scoped to the request market", async () => {
    serviceMocks.getSuperAdminDashboardKpis.mockResolvedValue(kpis);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/dashboard/kpis")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: kpis });
    expect(serviceMocks.getSuperAdminDashboardKpis).toHaveBeenCalledWith("IN");
  });

  it("returns top locations scoped to the request market", async () => {
    const payload = {
      locations: [
        {
          outletId: "33333333-3333-4333-8333-333333333333",
          name: "Canary Wharf",
          location: "London",
          currencyCode: "GBP",
          orders: 120,
          revenueMinor: 4800000,
          rating: 4.6,
          status: "live",
        },
      ],
    };
    serviceMocks.getSuperAdminDashboardTopLocations.mockResolvedValue(payload);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/dashboard/top-locations")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: payload });
    expect(
      serviceMocks.getSuperAdminDashboardTopLocations,
    ).toHaveBeenCalledWith("UK");
  });

  it("returns alerts with the unavailable-type note", async () => {
    const payload = {
      alerts: [
        {
          id: "complaint:abc",
          type: "unresponded-complaint",
          severity: "red",
          title: "Unresponded complaint · Canary Wharf",
          description: "Food was cold.",
          outletId: "33333333-3333-4333-8333-333333333333",
          timestamp: "2026-06-20T10:00:00.000Z",
        },
      ],
      unavailableTypes: ["preorder-capacity"],
    };
    serviceMocks.getSuperAdminDashboardAlerts.mockResolvedValue(payload);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/dashboard/alerts")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: payload });
    expect(serviceMocks.getSuperAdminDashboardAlerts).toHaveBeenCalledWith(
      "UK",
    );
  });

  it("returns the 6-month revenue trend scoped to the request market", async () => {
    const payload = {
      currencyCode: "INR",
      points: [
        {
          month: "2026-06",
          label: "Jun",
          amountMinor: 9800000,
          orders: 120,
          isCurrent: true,
        },
      ],
    };
    serviceMocks.getSuperAdminDashboardRevenueTrend.mockResolvedValue(payload);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/dashboard/revenue-trend")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: payload });
    expect(
      serviceMocks.getSuperAdminDashboardRevenueTrend,
    ).toHaveBeenCalledWith("IN");
  });
});
