import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

describe("account routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        memberships: [
          {
            id: "22222222-2222-2222-2222-222222222222",
            role: "super_admin",
            outletId: null,
            outletCode: null,
            outletName: null,
            outletCity: null,
          },
          {
            id: "77777777-7777-7777-7777-777777777777",
            role: "outlet_admin",
            outletId: "33333333-3333-3333-3333-333333333333",
            outletCode: "BOM-01",
            outletName: "Mumbai Outlet",
            outletCity: "Mumbai",
          },
        ],
      }),
    );
  });

  it("returns the signed-in account payload and preserves the request id", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/account/me")
      .set("x-dk-market", "IN")
      .set("x-request-id", "req-account-123");

    expect(response.status).toBe(200);
    expect(response.headers["x-request-id"]).toBe("req-account-123");
    expect(response.body).toEqual({
      data: {
        message: "Signed-in customer session is active.",
        market: "IN",
        user: {
          id: "11111111-1111-1111-1111-111111111111",
          name: "Test User",
          email: "test.user@example.com",
        },
        memberships: [
          {
            id: "22222222-2222-2222-2222-222222222222",
            role: "super_admin",
            outletCode: null,
            outletName: null,
          },
          {
            id: "77777777-7777-7777-7777-777777777777",
            role: "outlet_admin",
            outletCode: "BOM-01",
            outletName: "Mumbai Outlet",
          },
        ],
      },
    });
  });
});
