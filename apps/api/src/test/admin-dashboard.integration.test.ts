import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dashboardServiceMocks = vi.hoisted(() => ({
  getAdminDashboardSummary: vi.fn(),
  getAdminDashboardKitchenActivity: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/dashboard/dashboard.service.js", () => ({
  getAdminDashboardSummary: dashboardServiceMocks.getAdminDashboardSummary,
  getAdminDashboardKitchenActivity:
    dashboardServiceMocks.getAdminDashboardKitchenActivity,
}));

describe("admin dashboard routes", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const summary = {
    liveOrders: { count: 7, trend: { direction: "up", percent: 16.7 } },
    todaysRevenueMinor: 48250,
    todaysItemsRevenueMinor: 42000,
    todaysAdditionalChargesMinor: 6250,
    activeStaff: { current: 4, total: 6 },
    feedbackPending: 3,
    currencyCode: "GBP",
  };

  const kitchenActivity = {
    currencyCode: "GBP",
    kitchens: [
      {
        kitchenId: "44444444-4444-4444-4444-444444444444",
        brandId: "55555555-5555-5555-5555-555555555555",
        kitchenName: "Daddy's Grill",
        brandName: "Grill",
        status: "open",
        orders: 5,
        revenueMinor: 32000,
        avgPrepTimeMinutes: 12,
        staffCount: 2,
      },
    ],
  };

  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(dashboardServiceMocks).forEach((mock) => mock.mockReset());
    authorizationMocks.readAuthorizationContext.mockResolvedValue(authorization);
  });

  it("returns the dashboard summary for the requested market", async () => {
    dashboardServiceMocks.getAdminDashboardSummary.mockResolvedValue(summary);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/dashboard/summary")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: summary });
    expect(
      dashboardServiceMocks.getAdminDashboardSummary,
    ).toHaveBeenCalledWith(authorization, "UK");
  });

  it("returns kitchen activity for the requested market", async () => {
    dashboardServiceMocks.getAdminDashboardKitchenActivity.mockResolvedValue(
      kitchenActivity,
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/dashboard/kitchen-activity")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: kitchenActivity });
    expect(
      dashboardServiceMocks.getAdminDashboardKitchenActivity,
    ).toHaveBeenCalledWith(authorization, "UK");
  });

  it("returns 401 for unauthenticated requests", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/admin/dashboard/summary",
    );

    expect(response.status).toBe(401);
    expect(
      dashboardServiceMocks.getAdminDashboardSummary,
    ).not.toHaveBeenCalled();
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
    const response = await request(createApp()).get(
      "/api/v1/admin/dashboard/kitchen-activity",
    );

    expect(response.status).toBe(403);
    expect(
      dashboardServiceMocks.getAdminDashboardKitchenActivity,
    ).not.toHaveBeenCalled();
  });
});
