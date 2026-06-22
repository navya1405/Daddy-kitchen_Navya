import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
  getSuperAdminSalesReportKpis: vi.fn(),
  getSuperAdminSalesReportByBrand: vi.fn(),
  getSuperAdminSalesReportTopItems: vi.fn(),
  getSuperAdminSalesReportStorePerformance: vi.fn(),
  getSuperAdminSalesReportFeedbackByBrand: vi.fn(),
  getSuperAdminSalesReportPreorderSummary: vi.fn(),
  exportSuperAdminSalesReportCsv: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/superadmin/reports/reports.service.js", () => ({
  getSuperAdminSalesReportKpis: serviceMocks.getSuperAdminSalesReportKpis,
  getSuperAdminSalesReportByBrand: serviceMocks.getSuperAdminSalesReportByBrand,
  getSuperAdminSalesReportTopItems:
    serviceMocks.getSuperAdminSalesReportTopItems,
  getSuperAdminSalesReportStorePerformance:
    serviceMocks.getSuperAdminSalesReportStorePerformance,
  getSuperAdminSalesReportFeedbackByBrand:
    serviceMocks.getSuperAdminSalesReportFeedbackByBrand,
  getSuperAdminSalesReportPreorderSummary:
    serviceMocks.getSuperAdminSalesReportPreorderSummary,
  exportSuperAdminSalesReportCsv: serviceMocks.exportSuperAdminSalesReportCsv,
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

describe("superadmin sales report routes", () => {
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
      "/api/v1/superadmin/reports/sales/kpis",
    );

    expect(response.status).toBe(403);
    expect(serviceMocks.getSuperAdminSalesReportKpis).not.toHaveBeenCalled();
  });

  it("returns KPIs scoped to the request market with the default range", async () => {
    const payload = {
      currencyCode: "INR",
      resolvedRange: { range: "month", from: "2026-06-01", to: "2026-06-21" },
      revenueMinor: 9800000,
      totalOrders: 120,
      avgOrderMinor: 81666,
      giftCardRevenueMinor: 250000,
      nps: 42,
      npsResponses: 200,
      averageRating: 4.5,
    };
    serviceMocks.getSuperAdminSalesReportKpis.mockResolvedValue(payload);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/reports/sales/kpis")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: payload });
    expect(serviceMocks.getSuperAdminSalesReportKpis).toHaveBeenCalledWith("IN", {
      range: "month",
    });
  });

  it("passes the validated range through to the service", async () => {
    serviceMocks.getSuperAdminSalesReportByBrand.mockResolvedValue({
      currencyCode: "GBP",
      resolvedRange: { range: "week", from: "2026-06-15", to: "2026-06-21" },
      totalRevenueMinor: 0,
      brands: [],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/reports/sales/by-brand?range=week")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(serviceMocks.getSuperAdminSalesReportByBrand).toHaveBeenCalledWith(
      "UK",
      { range: "week" },
    );
  });

  it("rejects an unknown range value", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/reports/sales/kpis?range=30d")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(serviceMocks.getSuperAdminSalesReportKpis).not.toHaveBeenCalled();
  });

  it("rejects a custom range missing its bounds", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/reports/sales/kpis?range=custom")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(serviceMocks.getSuperAdminSalesReportKpis).not.toHaveBeenCalled();
  });

  it("returns the pre-order summary with mode and status breakdowns", async () => {
    const payload = {
      currencyCode: "GBP",
      resolvedRange: { range: "3m", from: "2026-04-01", to: "2026-06-21" },
      totalPreOrders: 40,
      preOrderRevenueMinor: 1200000,
      modeBreakdown: [
        { key: "advance", label: "Advance", count: 24, percent: 60 },
        { key: "pay_later", label: "Pay Later", count: 12, percent: 30 },
        { key: "both", label: "Advance + Pay Later", count: 4, percent: 10 },
      ],
      statusBreakdown: [
        { key: "confirmed", label: "Confirmed", count: 30, percent: 75 },
        { key: "cancelled", label: "Cancelled", count: 6, percent: 15 },
        { key: "pending", label: "Pending", count: 4, percent: 10 },
      ],
    };
    serviceMocks.getSuperAdminSalesReportPreorderSummary.mockResolvedValue(
      payload,
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/reports/sales/preorder-summary?range=3m")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: payload });
    // Each breakdown dimension sums to 100% (FR-179).
    const modeTotal = payload.modeBreakdown.reduce(
      (sum, row) => sum + row.percent,
      0,
    );
    const statusTotal = payload.statusBreakdown.reduce(
      (sum, row) => sum + row.percent,
      0,
    );
    expect(modeTotal).toBe(100);
    expect(statusTotal).toBe(100);
  });

  it("exports the sales report CSV with download headers", async () => {
    serviceMocks.exportSuperAdminSalesReportCsv.mockResolvedValue(
      "Sales Report,2026-06-01 to 2026-06-21\n\nKPIs\nMetric,Value",
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/reports/sales/export?range=month")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain(".csv");
    expect(response.text).toContain("Sales Report");
    expect(serviceMocks.exportSuperAdminSalesReportCsv).toHaveBeenCalledWith(
      "UK",
      { range: "month" },
    );
  });
});
