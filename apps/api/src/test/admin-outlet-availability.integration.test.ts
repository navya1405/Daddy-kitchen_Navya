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
  Prisma: { DbNull: Symbol("DbNull") },
}));

const outletId = "33333333-3333-3333-3333-333333333333";
const schedule = Object.fromEntries(
  [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ].map((day) => [day, ["00:00-23:59"]]),
);
const selectedFields = {
  id: true,
  isActive: true,
  timezone: true,
  operatingHours: true,
  orderingOverride: true,
  orderingOverrideUntil: true,
  orderingOverrideReason: true,
};

describe("admin outlet availability routes", () => {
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

  it("returns availability scoped to the assigned outlet", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: outletId,
      isActive: true,
      timezone: "Europe/London",
      operatingHours: schedule,
      orderingOverride: null,
      orderingOverrideUntil: null,
      orderingOverrideReason: null,
    });
    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get(
      "/api/v1/admin/outlet-availability",
    );

    expect(response.status).toBe(200);
    expect(dbMocks.outletFindFirst).toHaveBeenCalledWith({
      where: { id: outletId, market: "UK" },
      select: selectedFields,
    });
    expect(response.body.data).toEqual(
      expect.objectContaining({
        operatingHours: schedule,
        timezone: "Europe/London",
        orderingOverride: null,
        effective: expect.objectContaining({ open: true, source: "schedule" }),
      }),
    );
  });

  it("updates schedule, timezone, and manual closure fields", async () => {
    const current = {
      id: outletId,
      isActive: true,
      timezone: "Europe/London",
      operatingHours: schedule,
      orderingOverride: null,
      orderingOverrideUntil: null,
      orderingOverrideReason: null,
    };
    const until = "2099-07-20T20:00:00.000Z";
    dbMocks.outletFindFirst.mockResolvedValue(current);
    dbMocks.outletUpdate.mockResolvedValue({
      ...current,
      timezone: "Asia/Kolkata",
      orderingOverride: "closed",
      orderingOverrideUntil: new Date(until),
      orderingOverrideReason: "Private event",
    });
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch("/api/v1/admin/outlet-availability")
      .send({
        operatingHours: schedule,
        timezone: "Asia/Kolkata",
        orderingOverride: "closed",
        orderingOverrideUntil: until,
        orderingOverrideReason: "Private event",
      });

    expect(response.status).toBe(200);
    expect(dbMocks.outletUpdate).toHaveBeenCalledWith({
      where: { id: outletId },
      data: {
        operatingHours: schedule,
        timezone: "Asia/Kolkata",
        orderingOverride: "closed",
        orderingOverrideUntil: new Date(until),
        orderingOverrideReason: "Private event",
      },
      select: selectedFields,
    });
    expect(response.body.data).toEqual(
      expect.objectContaining({
        orderingOverride: "closed",
        orderingOverrideUntil: until,
        orderingOverrideReason: "Private event",
        effective: expect.objectContaining({
          reason: "manual_closed",
          source: "manual_override",
        }),
      }),
    );
  });

  it("rejects invalid updates before loading the assigned outlet", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch("/api/v1/admin/outlet-availability")
      .send({ timezone: "Not/A_Timezone", orderingOverride: "sometimes" });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(dbMocks.outletFindFirst).not.toHaveBeenCalled();
    expect(dbMocks.outletUpdate).not.toHaveBeenCalled();
  });

  it("rejects past expiries and override details without an override", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: outletId,
      isActive: true,
      timezone: "Europe/London",
      operatingHours: schedule,
      orderingOverride: null,
      orderingOverrideUntil: null,
      orderingOverrideReason: null,
    });
    const { createApp } = await import("@/app.js");

    const pastExpiry = await request(createApp())
      .patch("/api/v1/admin/outlet-availability")
      .send({
        orderingOverride: "closed",
        orderingOverrideUntil: "2020-01-01T00:00:00.000Z",
      });
    const orphanReason = await request(createApp())
      .patch("/api/v1/admin/outlet-availability")
      .send({ orderingOverrideReason: "No override selected" });

    expect(pastExpiry.status).toBe(422);
    expect(pastExpiry.body.error.message).toContain("future");
    expect(orphanReason.status).toBe(422);
    expect(orphanReason.body.error.message).toContain("override is required");
    expect(dbMocks.outletUpdate).not.toHaveBeenCalled();
  });
});
