import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const usersServiceMocks = vi.hoisted(() => ({
  searchAdminUsers: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/admin/users/users.service.js", () => ({
  searchAdminUsers: usersServiceMocks.searchAdminUsers,
}));

describe("admin user search route", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
  });

  const searchResult = {
    page: 1,
    pageSize: 20,
    total: 1,
    totalPages: 1,
    users: [
      {
        id: "99999999-9999-4999-8999-999999999999",
        name: "Ops User",
        email: "ops@example.com",
        emailVerified: true,
        createdAt: "2026-06-01T00:00:00.000Z",
      },
    ],
  };

  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    usersServiceMocks.searchAdminUsers.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      authorization,
    );
  });

  it("searches accounts with parsed and coerced query params", async () => {
    usersServiceMocks.searchAdminUsers.mockResolvedValue(searchResult);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/admin/users/search?search=ops&page=2&pageSize=5")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: searchResult });
    expect(usersServiceMocks.searchAdminUsers).toHaveBeenCalledWith({
      search: "ops",
      page: 2,
      pageSize: 5,
    });
  });

  it("defaults pagination when only a search term is given", async () => {
    usersServiceMocks.searchAdminUsers.mockResolvedValue(searchResult);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/admin/users/search?search=ops",
    );

    expect(response.status).toBe(200);
    expect(usersServiceMocks.searchAdminUsers).toHaveBeenCalledWith({
      search: "ops",
      page: 1,
      pageSize: 20,
    });
  });

  it("rejects an out-of-range page size", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/admin/users/search?pageSize=500",
    );

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(usersServiceMocks.searchAdminUsers).not.toHaveBeenCalled();
  });
});
