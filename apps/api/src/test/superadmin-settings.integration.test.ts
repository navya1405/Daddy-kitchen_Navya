import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
  getSuperAdminPlatformConfig: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/superadmin/settings/settings.service.js", () => ({
  getSuperAdminPlatformConfig: serviceMocks.getSuperAdminPlatformConfig,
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

describe("superadmin settings routes", () => {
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
      "/api/v1/superadmin/settings/config",
    );

    expect(response.status).toBe(403);
    expect(serviceMocks.getSuperAdminPlatformConfig).not.toHaveBeenCalled();
  });

  it("returns the read-only platform facts scoped to the request market", async () => {
    const payload = {
      market: "IN",
      currencyCode: "INR",
      taxMode: "GST",
      paymentProvider: "razorpay",
    };
    serviceMocks.getSuperAdminPlatformConfig.mockResolvedValue(payload);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/settings/config")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: payload });
    expect(serviceMocks.getSuperAdminPlatformConfig).toHaveBeenCalledWith("IN");
  });
});
