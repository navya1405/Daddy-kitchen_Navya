import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const superAdminServiceMocks = vi.hoisted(() => ({
  createOutlet: vi.fn(),
  deleteOutlet: vi.fn(),
  getSuperAdminDashboard: vi.fn(),
  getSuperAdminPing: vi.fn(),
  grantOutletAdminAccess: vi.fn(),
  listOutlets: vi.fn(),
  listUsers: vi.fn(),
  updateOutlet: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/superadmin/superadmin.service.js", () => ({
  createOutlet: superAdminServiceMocks.createOutlet,
  deleteOutlet: superAdminServiceMocks.deleteOutlet,
  getSuperAdminDashboard: superAdminServiceMocks.getSuperAdminDashboard,
  getSuperAdminPing: superAdminServiceMocks.getSuperAdminPing,
  grantOutletAdminAccess: superAdminServiceMocks.grantOutletAdminAccess,
  listOutlets: superAdminServiceMocks.listOutlets,
  listUsers: superAdminServiceMocks.listUsers,
  updateOutlet: superAdminServiceMocks.updateOutlet,
}));

describe("superadmin routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    superAdminServiceMocks.createOutlet.mockReset();
    superAdminServiceMocks.deleteOutlet.mockReset();
    superAdminServiceMocks.getSuperAdminDashboard.mockReset();
    superAdminServiceMocks.getSuperAdminPing.mockReset();
    superAdminServiceMocks.grantOutletAdminAccess.mockReset();
    superAdminServiceMocks.listOutlets.mockReset();
    superAdminServiceMocks.listUsers.mockReset();
    superAdminServiceMocks.updateOutlet.mockReset();

    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext(),
    );
  });

  it("returns a validation envelope for invalid outlet creation payloads", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/outlets")
      .send({});

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.message).toBe("Request validation failed.");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: "code",
        }),
      ]),
    );
    expect(superAdminServiceMocks.createOutlet).not.toHaveBeenCalled();
  });

  it("rejects invalid outlet email payloads", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/outlets")
      .set("x-dk-market", "IN")
      .send({
        code: "BOM-01",
        name: "Mumbai Outlet",
        email: "not-an-email",
        isActive: true,
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(superAdminServiceMocks.createOutlet).not.toHaveBeenCalled();
  });

  it("rejects invalid outlet latitude payloads", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/outlets")
      .set("x-dk-market", "IN")
      .send({
        code: "BOM-01",
        name: "Mumbai Outlet",
        latitude: "twelve",
        isActive: true,
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(superAdminServiceMocks.createOutlet).not.toHaveBeenCalled();
  });

  it("returns a consistent outlet contract for successful outlet creation", async () => {
    const createdOutlet = {
      id: "44444444-4444-4444-4444-444444444444",
      code: "BOM-01",
      name: "Mumbai Outlet",
      market: "IN",
      city: "Mumbai",
      address: "Bandra West",
      postalCode: "400050",
      phone: "+91 98765 43210",
      email: "mumbai.outlet@example.com",
      timezone: "Asia/Kolkata",
      latitude: 19.0596,
      longitude: 72.8295,
      defaultDeliveryRadiusKm: 7.5,
      operatingHours: {
        monday: [{ open: "09:00", close: "22:00" }],
      },
      isActive: true,
      createdAt: "2026-04-16T00:00:00.000Z",
      updatedAt: "2026-04-16T00:00:00.000Z",
    };

    superAdminServiceMocks.createOutlet.mockResolvedValue(createdOutlet);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/outlets")
      .set("x-dk-market", "IN")
      .send({
        code: "BOM-01",
        name: "Mumbai Outlet",
        city: "Mumbai",
        address: "Bandra West",
        postalCode: "400050",
        phone: "+91 98765 43210",
        email: "mumbai.outlet@example.com",
        timezone: "Asia/Kolkata",
        latitude: 19.0596,
        longitude: 72.8295,
        defaultDeliveryRadiusKm: 7.5,
        operatingHours: {
          monday: [{ open: "09:00", close: "22:00" }],
        },
        isActive: true,
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      data: createdOutlet,
    });
    expect(superAdminServiceMocks.createOutlet).toHaveBeenCalledWith("IN", {
      code: "BOM-01",
      name: "Mumbai Outlet",
      city: "Mumbai",
      address: "Bandra West",
      postalCode: "400050",
      phone: "+91 98765 43210",
      email: "mumbai.outlet@example.com",
      timezone: "Asia/Kolkata",
      latitude: 19.0596,
      longitude: 72.8295,
      defaultDeliveryRadiusKm: 7.5,
      operatingHours: {
        monday: [{ open: "09:00", close: "22:00" }],
      },
      isActive: true,
    });
  });

  it("returns the expanded outlet contract for outlet updates", async () => {
    const updatedOutlet = {
      id: "44444444-4444-4444-8444-444444444444",
      code: "BOM-01",
      name: "Mumbai Flagship Outlet",
      market: "IN",
      city: "Mumbai",
      address: "Bandra West",
      postalCode: "400050",
      phone: "+91 99887 76655",
      email: "flagship@example.com",
      timezone: "Asia/Kolkata",
      latitude: 19.0596,
      longitude: 72.8295,
      defaultDeliveryRadiusKm: 10,
      operatingHours: {
        sunday: [{ open: "10:00", close: "20:00" }],
      },
      isActive: false,
      createdAt: "2026-04-16T00:00:00.000Z",
      updatedAt: "2026-04-17T00:00:00.000Z",
    };

    superAdminServiceMocks.updateOutlet.mockResolvedValue(updatedOutlet);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .put("/api/v1/superadmin/outlets/44444444-4444-4444-8444-444444444444")
      .set("x-dk-market", "IN")
      .send({
        name: "Mumbai Flagship Outlet",
        phone: "+91 99887 76655",
        email: "flagship@example.com",
        defaultDeliveryRadiusKm: 10,
        operatingHours: {
          sunday: [{ open: "10:00", close: "20:00" }],
        },
        isActive: false,
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: updatedOutlet,
    });
    expect(superAdminServiceMocks.updateOutlet).toHaveBeenCalledWith(
      "IN",
      "44444444-4444-4444-8444-444444444444",
      {
        name: "Mumbai Flagship Outlet",
        phone: "+91 99887 76655",
        email: "flagship@example.com",
        defaultDeliveryRadiusKm: 10,
        operatingHours: {
          sunday: [{ open: "10:00", close: "20:00" }],
        },
        isActive: false,
      },
    );
  });

  it("returns the expected DTO list for superadmin users", async () => {
    const users = [
      {
        id: "55555555-5555-5555-5555-555555555555",
        name: "Alice Admin",
        email: "alice.admin@example.com",
      },
      {
        id: "66666666-6666-6666-6666-666666666666",
        name: "Bob Manager",
        email: "bob.manager@example.com",
      },
    ];

    superAdminServiceMocks.listUsers.mockResolvedValue(users);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/superadmin/users");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: users,
    });
    expect(superAdminServiceMocks.listUsers).toHaveBeenCalledTimes(1);
  });
});
