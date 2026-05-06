import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  findMany: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaUser: (
    _userId: string | null | undefined,
    callback: () => unknown,
  ) => callback(),
  prisma: {
    outlet: {
      findMany: dbMocks.findMany,
    },
  },
}));

describe("serviceability routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);
    dbMocks.findMany.mockReset();
  });

  it("resolves a matching outlet and zone from coordinates", async () => {
    dbMocks.findMany.mockResolvedValue([
      {
        id: "33333333-3333-3333-3333-333333333333",
        code: "VIZAG-01",
        name: "Visakhapatnam Outlet",
        latitude: { toNumber: () => 17.6868 },
        longitude: { toNumber: () => 83.2185 },
        defaultDeliveryRadiusKm: { toNumber: () => 5 },
        deliveryZones: [
          {
            id: "44444444-4444-4444-4444-444444444444",
            type: "radius",
            radiusKm: { toNumber: () => 5 },
            polygon: null,
            feeMinor: 3000,
            minimumOrderMinor: 20000,
            estimatedMinutes: 35,
            sortOrder: 0,
            isDefault: true,
          },
        ],
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/serviceability")
      .set("x-dk-market", "IN")
      .send({ latitude: 17.6868, longitude: 83.2185 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        serviceable: true,
        outlet: {
          id: "33333333-3333-3333-3333-333333333333",
          code: "VIZAG-01",
          name: "Visakhapatnam Outlet",
        },
        zone: {
          id: "44444444-4444-4444-4444-444444444444",
          type: "radius",
          feeMinor: 3000,
          minimumOrderMinor: 20000,
          estimatedMinutes: 35,
        },
      },
    });
  });

  it("returns a non-serviceable result when no outlet matches the coordinates", async () => {
    dbMocks.findMany.mockResolvedValue([
      {
        id: "33333333-3333-3333-3333-333333333333",
        code: "VIZAG-01",
        name: "Visakhapatnam Outlet",
        latitude: { toNumber: () => 17.6868 },
        longitude: { toNumber: () => 83.2185 },
        defaultDeliveryRadiusKm: { toNumber: () => 1 },
        deliveryZones: [],
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/serviceability")
      .send({ latitude: 18.5, longitude: 84.1 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        serviceable: false,
        reason: "No active outlet serves this location yet.",
        outlet: null,
        zone: null,
      },
    });
  });

  it("returns 422 for invalid coordinates before touching the database", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/serviceability")
      .send({ latitude: 123, longitude: 83.2185 });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(dbMocks.findMany).not.toHaveBeenCalled();
  });
});
