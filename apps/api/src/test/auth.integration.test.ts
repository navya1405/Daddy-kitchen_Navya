import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

describe("authorization middleware", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
  });

  it("returns 401 for unauthenticated protected requests", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/account/me");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: {
        code: "UNAUTHENTICATED",
        message: "Sign in required.",
      },
    });
  });

  it("returns 403 when a signed-in user lacks superadmin access", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        hasSuperAdminAccess: false,
        isGlobalSuperAdmin: false,
        memberships: [],
        accessibleOutlets: [],
      }),
    );

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/superadmin/ping");

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: {
        code: "FORBIDDEN",
        message: "Active super_admin membership required.",
      },
    });
  });
});
