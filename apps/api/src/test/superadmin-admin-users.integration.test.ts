import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
  listSuperAdminAdminUsers: vi.fn(),
  createSuperAdminAdminUser: vi.fn(),
  updateSuperAdminAdminUser: vi.fn(),
  deactivateSuperAdminAdminUser: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock(
  "@/modules/superadmin/admin-users/admin-users.service.js",
  () => serviceMocks,
);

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

const adminUser = {
  id: "11111111-1111-4111-8111-111111111111",
  userId: "22222222-2222-4222-8222-222222222222",
  name: "Asha Rao",
  email: "asha@example.com",
  emailVerified: true,
  role: "outlet_admin" as const,
  outletId: "33333333-3333-4333-8333-333333333333",
  outletCode: "BLR-01",
  outletName: "Koramangala",
  isActive: true,
  createdAt: "2026-06-01T00:00:00.000Z",
  updatedAt: "2026-06-01T00:00:00.000Z",
};

describe("superadmin admin-users routes", () => {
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
      "/api/v1/superadmin/admin-users",
    );

    expect(response.status).toBe(403);
    expect(serviceMocks.listSuperAdminAdminUsers).not.toHaveBeenCalled();
  });

  it("lists admin users scoped to the request market", async () => {
    serviceMocks.listSuperAdminAdminUsers.mockResolvedValue([adminUser]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/admin-users")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { adminUsers: [adminUser] } });
    expect(serviceMocks.listSuperAdminAdminUsers).toHaveBeenCalledWith("IN");
  });

  it("creates an admin user", async () => {
    serviceMocks.createSuperAdminAdminUser.mockResolvedValue(adminUser);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/admin-users")
      .set("x-dk-market", "IN")
      .send({
        name: "Asha Rao",
        email: "Asha@example.com",
        role: "outlet_admin",
        outletId: "33333333-3333-4333-8333-333333333333",
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: adminUser });
    expect(serviceMocks.createSuperAdminAdminUser).toHaveBeenCalledWith(
      expect.objectContaining({
        market: "IN",
        input: expect.objectContaining({
          // email is normalized to lowercase by the schema.
          email: "asha@example.com",
          role: "outlet_admin",
        }),
      }),
    );
  });

  it("rejects an invalid role on create", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/admin-users")
      .set("x-dk-market", "IN")
      .send({
        name: "Asha Rao",
        email: "asha@example.com",
        role: "super_admin",
      });

    expect(response.status).toBe(422);
    expect(serviceMocks.createSuperAdminAdminUser).not.toHaveBeenCalled();
  });

  it("updates an admin user assignment", async () => {
    const updated = { ...adminUser, role: "reports_viewer" as const };
    serviceMocks.updateSuperAdminAdminUser.mockResolvedValue(updated);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch(`/api/v1/superadmin/admin-users/${adminUser.id}`)
      .set("x-dk-market", "IN")
      .send({ role: "reports_viewer" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: updated });
    expect(serviceMocks.updateSuperAdminAdminUser).toHaveBeenCalledWith(
      expect.objectContaining({
        market: "IN",
        id: adminUser.id,
        input: { role: "reports_viewer" },
      }),
    );
  });

  it("rejects an empty update body", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch(`/api/v1/superadmin/admin-users/${adminUser.id}`)
      .set("x-dk-market", "IN")
      .send({});

    expect(response.status).toBe(422);
    expect(serviceMocks.updateSuperAdminAdminUser).not.toHaveBeenCalled();
  });

  it("deactivates an admin user assignment", async () => {
    const deactivated = { ...adminUser, isActive: false };
    serviceMocks.deactivateSuperAdminAdminUser.mockResolvedValue(deactivated);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/superadmin/admin-users/${adminUser.id}/deactivate`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: deactivated });
    expect(serviceMocks.deactivateSuperAdminAdminUser).toHaveBeenCalledWith(
      expect.objectContaining({ market: "IN", id: adminUser.id }),
    );
  });
});
