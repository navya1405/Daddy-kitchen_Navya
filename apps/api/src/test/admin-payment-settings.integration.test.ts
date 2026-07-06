import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  outletFindFirst: vi.fn(),
  outletUpdate: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_context: unknown, callback: () => unknown) =>
    callback(),
  runWithPrismaUser: (
    _userId: string | null | undefined,
    callback: () => unknown,
  ) => callback(),
  prisma: {
    outlet: {
      findFirst: dbMocks.outletFindFirst,
      update: dbMocks.outletUpdate,
    },
  },
  Prisma: {
    DbNull: Symbol("DbNull"),
  },
}));

describe("admin payment settings routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(
      createAuthorizationContext({
        hasAdminAccess: true,
        hasSuperAdminAccess: false,
        isGlobalSuperAdmin: false,
      }),
    );
    dbMocks.outletFindFirst.mockReset();
    dbMocks.outletUpdate.mockReset();
  });

  it("returns normalized settings for the admin outlet", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-3333-3333-333333333333",
      paymentSettings: {
        online: { enabled: true, guestsEnabled: false },
        cod: { enabled: false, guestsEnabled: true },
      },
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/admin/payment-settings",
    );

    expect(response.status).toBe(200);
    expect(dbMocks.outletFindFirst).toHaveBeenCalledWith({
      where: {
        id: "33333333-3333-3333-3333-333333333333",
        market: "UK",
      },
      select: { id: true, paymentSettings: true },
    });
    expect(response.body).toEqual({
      data: {
        online: { enabled: true, guestsEnabled: false },
        cod: { enabled: false, guestsEnabled: false },
        payAtPickup: { enabled: false, guestsEnabled: false },
      },
    });
  });

  it("persists normalized settings for the admin outlet", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-3333-3333-333333333333",
      paymentSettings: null,
    });
    dbMocks.outletUpdate.mockResolvedValue({
      paymentSettings: {
        online: { enabled: true, guestsEnabled: false },
        cod: { enabled: false, guestsEnabled: false },
        payAtPickup: { enabled: true, guestsEnabled: true },
      },
    });

    const body = {
      online: { enabled: true, guestsEnabled: false },
      cod: { enabled: false, guestsEnabled: true },
      payAtPickup: { enabled: true, guestsEnabled: true },
    };

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch("/api/v1/admin/payment-settings")
      .send(body);

    expect(response.status).toBe(200);
    expect(dbMocks.outletUpdate).toHaveBeenCalledWith({
      where: { id: "33333333-3333-3333-3333-333333333333" },
      data: {
        paymentSettings: {
          online: { enabled: true, guestsEnabled: false },
          cod: { enabled: false, guestsEnabled: false },
          payAtPickup: { enabled: true, guestsEnabled: true },
        },
      },
      select: { paymentSettings: true },
    });
    expect(response.body.data).toEqual({
      online: { enabled: true, guestsEnabled: false },
      cod: { enabled: false, guestsEnabled: false },
      payAtPickup: { enabled: true, guestsEnabled: true },
    });
  });
});
