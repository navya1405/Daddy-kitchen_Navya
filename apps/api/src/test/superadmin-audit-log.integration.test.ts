import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
  getSuperAdminRecentAuditLog: vi.fn(),
  getSuperAdminAuditLog: vi.fn(),
  exportSuperAdminAuditLogCsv: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/superadmin/audit-log/audit-log.service.js", () => ({
  getSuperAdminRecentAuditLog: serviceMocks.getSuperAdminRecentAuditLog,
  getSuperAdminAuditLog: serviceMocks.getSuperAdminAuditLog,
  exportSuperAdminAuditLogCsv: serviceMocks.exportSuperAdminAuditLogCsv,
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

describe("superadmin audit-log routes", () => {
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
      "/api/v1/superadmin/audit-log/recent",
    );

    expect(response.status).toBe(403);
    expect(serviceMocks.getSuperAdminRecentAuditLog).not.toHaveBeenCalled();
  });

  it("returns the recent log scoped to the request market", async () => {
    const payload = { entries: [] };
    serviceMocks.getSuperAdminRecentAuditLog.mockResolvedValue(payload);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/audit-log/recent")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: payload });
    expect(serviceMocks.getSuperAdminRecentAuditLog).toHaveBeenCalledWith("IN");
  });

  it("passes filters and coerced pagination through to the service", async () => {
    serviceMocks.getSuperAdminAuditLog.mockResolvedValue({
      entries: [],
      page: 2,
      pageSize: 50,
      total: 0,
      totalPages: 0,
      facets: { modules: [], actions: [] },
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get(
        "/api/v1/superadmin/audit-log?module=superadmin-settings&page=2&pageSize=50",
      )
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(serviceMocks.getSuperAdminAuditLog).toHaveBeenCalledWith("UK", {
      module: "superadmin-settings",
      page: 2,
      pageSize: 50,
    });
  });

  it("rejects a reversed date range", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/audit-log?from=2026-06-21&to=2026-06-01")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(422);
    expect(serviceMocks.getSuperAdminAuditLog).not.toHaveBeenCalled();
  });

  it("exports the audit log CSV with download headers", async () => {
    serviceMocks.exportSuperAdminAuditLogCsv.mockResolvedValue(
      "Timestamp,User,Email,Role,Actor Type,Module,Action",
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/audit-log/export?module=orders")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/csv");
    expect(response.headers["content-disposition"]).toContain(".csv");
    expect(serviceMocks.exportSuperAdminAuditLogCsv).toHaveBeenCalledWith("UK", {
      module: "orders",
    });
  });
});
