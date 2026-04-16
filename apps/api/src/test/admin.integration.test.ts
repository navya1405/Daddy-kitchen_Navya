import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

describe("admin routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
  });

  it("returns the admin ping payload for an authorized admin", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        hasAdminAccess: true,
        hasSuperAdminAccess: true,
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/ping")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        message: "Admin route works",
        market: "UK",
        userId: "11111111-1111-1111-1111-111111111111",
      },
    });
  });

  it("returns the admin dashboard payload for an outlet admin", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        memberships: [
          {
            id: "88888888-8888-8888-8888-888888888888",
            role: "outlet_admin",
            outletId: "33333333-3333-3333-3333-333333333333",
            outletCode: "LDN-01",
            outletName: "London Outlet",
            outletCity: "London",
          },
        ],
        accessibleOutlets: [
          {
            id: "33333333-3333-3333-3333-333333333333",
            code: "LDN-01",
            name: "London Outlet",
            city: "London",
          },
        ],
        hasAdminAccess: true,
        hasSuperAdminAccess: false,
        isGlobalSuperAdmin: false,
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/admin/dashboard");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        message: "Admin authorization passed. Dummy admin data is ready.",
        market: "UK",
        role: "outlet_admin",
        user: {
          id: "11111111-1111-1111-1111-111111111111",
          name: "Test User",
          email: "test.user@example.com",
        },
        accessibleOutlets: [
          {
            id: "33333333-3333-3333-3333-333333333333",
            code: "LDN-01",
            name: "London Outlet",
            city: "London",
          },
        ],
        permissions: [
          "menu:read",
          "orders:read",
          "outlets:read",
          "outlet:manage",
        ],
      },
    });
  });
});
