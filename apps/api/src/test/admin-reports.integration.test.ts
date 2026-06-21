import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const reportsServiceMocks = vi.hoisted(() => ({
  getAdminReportSummary: vi.fn(),
  getAdminReportTopItems: vi.fn(),
  getAdminReportByBrand: vi.fn(),
  getAdminReportItemFeedback: vi.fn(),
  exportAdminReportCsv: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/reports/reports.service.js", () => ({
  getAdminReportSummary: reportsServiceMocks.getAdminReportSummary,
  getAdminReportTopItems: reportsServiceMocks.getAdminReportTopItems,
  getAdminReportByBrand: reportsServiceMocks.getAdminReportByBrand,
  getAdminReportItemFeedback: reportsServiceMocks.getAdminReportItemFeedback,
  exportAdminReportCsv: reportsServiceMocks.exportAdminReportCsv,
}));

const BRAND_ID = "55555555-5555-4555-8555-555555555555";

describe("admin reports routes", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const summaryResult = {
    currencyCode: "GBP",
    resolvedRange: { range: "today", from: "2026-06-21", to: "2026-06-21" },
    totalRevenueMinor: 12_000,
    itemsRevenueMinor: 10_000,
    additionalChargesMinor: 2_000,
    totalOrders: 4,
    avgOrderValueMinor: 3_000,
    topBrand: { brandId: BRAND_ID, brandName: "Grill", revenueMinor: 8_000 },
  };

  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    Object.values(reportsServiceMocks).forEach((mock) => mock.mockReset());
    authorizationMocks.readAuthorizationContext.mockResolvedValue(authorization);
  });

  it("returns the sales summary with parsed range defaults", async () => {
    reportsServiceMocks.getAdminReportSummary.mockResolvedValue(summaryResult);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/reports/sales/summary")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: summaryResult });
    expect(reportsServiceMocks.getAdminReportSummary).toHaveBeenCalledWith(
      authorization,
      "UK",
      { range: "today" },
    );
  });

  it("forwards range, sort, and brand filters to top-items", async () => {
    reportsServiceMocks.getAdminReportTopItems.mockResolvedValue({
      currencyCode: "GBP",
      sort: "orders",
      items: [],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        `/api/v1/admin/reports/sales/top-items?range=week&sort=orders&brandId=${BRAND_ID}`,
      )
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(reportsServiceMocks.getAdminReportTopItems).toHaveBeenCalledWith(
      authorization,
      "UK",
      { range: "week", sort: "orders", brandId: BRAND_ID },
    );
  });

  it("accepts a custom range with explicit bounds", async () => {
    reportsServiceMocks.getAdminReportByBrand.mockResolvedValue({
      currencyCode: "GBP",
      totalRevenueMinor: 0,
      brands: [],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        "/api/v1/admin/reports/sales/by-brand?range=custom&from=2026-06-01&to=2026-06-21",
      )
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(reportsServiceMocks.getAdminReportByBrand).toHaveBeenCalledWith(
      authorization,
      "UK",
      { range: "custom", from: "2026-06-01", to: "2026-06-21" },
    );
  });

  it("rejects a custom range missing its bounds", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/reports/sales/summary?range=custom")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(reportsServiceMocks.getAdminReportSummary).not.toHaveBeenCalled();
  });

  it("rejects an unknown range preset", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/reports/sales/summary?range=decade")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(reportsServiceMocks.getAdminReportSummary).not.toHaveBeenCalled();
  });

  it("rejects an unknown top-items sort", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/reports/sales/top-items?sort=banana")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(reportsServiceMocks.getAdminReportTopItems).not.toHaveBeenCalled();
  });

  it("returns the item feedback overview", async () => {
    const overview = {
      items: [
        {
          menuItemId: "66666666-6666-4666-8666-666666666666",
          itemName: "Smash Burger",
          brandName: "Grill",
          averageRating: 4.5,
          reviewCount: 8,
          topSnippet: "Best burger in town!",
        },
      ],
    };
    reportsServiceMocks.getAdminReportItemFeedback.mockResolvedValue(overview);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/reports/sales/item-feedback")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: overview });
  });

  it("streams the CSV export with the expected headers", async () => {
    reportsServiceMocks.exportAdminReportCsv.mockResolvedValue(
      "Item,Brand\nSmash Burger,Grill",
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/reports/sales/export")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain(
      "sales-report-export.csv",
    );
    expect(response.text).toContain("Smash Burger,Grill");
  });

  it("returns 401 for unauthenticated requests", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/admin/reports/sales/summary",
    );

    expect(response.status).toBe(401);
    expect(reportsServiceMocks.getAdminReportSummary).not.toHaveBeenCalled();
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
      "/api/v1/admin/reports/sales/summary",
    );

    expect(response.status).toBe(403);
    expect(reportsServiceMocks.getAdminReportSummary).not.toHaveBeenCalled();
  });
});
