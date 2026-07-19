import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  findFirst: vi.fn(),
}));

const operatingHours = {
  monday: ["00:00-23:59"],
  tuesday: ["00:00-23:59"],
  wednesday: ["00:00-23:59"],
  thursday: ["00:00-23:59"],
  friday: ["00:00-23:59"],
  saturday: ["00:00-23:59"],
  sunday: ["00:00-23:59"],
};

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
      findFirst: dbMocks.findFirst,
    },
  },
  Prisma: {
    DbNull: Symbol("DbNull"),
  },
}));

describe("metadata routes", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);
    dbMocks.findMany.mockReset();
    dbMocks.findFirst.mockReset();
  });

  it("returns active outlet metadata for requested market", async () => {
    dbMocks.findMany.mockResolvedValue([
      {
        id: "33333333-3333-3333-3333-333333333333",
        code: "BLR-01",
        name: "Bangalore Outlet",
        market: "IN",
        city: "Bangalore",
        address: "1 MG Road",
        postalCode: "560001",
        timezone: "Asia/Kolkata",
        latitude: { toNumber: () => 12.9716 },
        longitude: { toNumber: () => 77.5946 },
        defaultDeliveryRadiusKm: { toNumber: () => 7.5 },
        operatingHours,
        paymentSettings: null,
        deliveryZones: [
          {
            id: "44444444-4444-4444-4444-444444444444",
            type: "radius",
            code: "BLR-CORE",
            name: "Core Radius",
            radiusKm: { toNumber: () => 5 },
            polygon: null,
            feeMinor: 2500,
            minimumOrderMinor: 15000,
            estimatedMinutes: 35,
            sortOrder: 0,
            isDefault: true,
          },
        ],
      },
    ]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/metadata/outlets")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.findMany).toHaveBeenCalledWith({
      where: {
        market: "IN",
        isActive: true,
      },
      orderBy: [{ name: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        code: true,
        name: true,
        market: true,
        city: true,
        address: true,
        postalCode: true,
        timezone: true,
        latitude: true,
        longitude: true,
        defaultDeliveryRadiusKm: true,
        operatingHours: true,
        paymentSettings: true,
        deliveryZones: {
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            type: true,
            code: true,
            name: true,
            radiusKm: true,
            polygon: true,
            feeMinor: true,
            minimumOrderMinor: true,
            estimatedMinutes: true,
            sortOrder: true,
            isDefault: true,
          },
        },
      },
    });
    expect(response.body).toEqual({
      data: [
        {
          id: "33333333-3333-3333-3333-333333333333",
          code: "BLR-01",
          name: "Bangalore Outlet",
          market: "IN",
          city: "Bangalore",
          address: "1 MG Road",
          postalCode: "560001",
          timezone: "Asia/Kolkata",
          latitude: 12.9716,
          longitude: 77.5946,
          defaultDeliveryRadiusKm: 7.5,
          operatingHours,
          paymentSettings: {
            online: { enabled: true, guestsEnabled: true },
            cod: { enabled: false, guestsEnabled: false },
            payAtPickup: { enabled: false, guestsEnabled: false },
          },
          deliveryZones: [
            {
              id: "44444444-4444-4444-4444-444444444444",
              type: "radius",
              code: "BLR-CORE",
              name: "Core Radius",
              radiusKm: 5,
              polygon: null,
              feeMinor: 2500,
              minimumOrderMinor: 15000,
              estimatedMinutes: 35,
              sortOrder: 0,
              isDefault: true,
            },
          ],
        },
      ],
    });
  });

  it("uses default market context when header missing", async () => {
    dbMocks.findMany.mockResolvedValue([]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp()).get("/api/v1/metadata/outlets");

    expect(response.status).toBe(200);
    expect(dbMocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ market: "UK", isActive: true }),
      }),
    );
    expect(response.body).toEqual({ data: [] });
  });

  it("returns one active outlet by code in the requested market", async () => {
    dbMocks.findFirst.mockResolvedValue({
      id: "33333333-3333-3333-3333-333333333333",
      code: "BLR-01",
      name: "Bangalore Outlet",
      market: "IN",
      city: "Bangalore",
      address: "1 MG Road",
      postalCode: "560001",
      timezone: "Asia/Kolkata",
      latitude: { toNumber: () => 12.9716 },
      longitude: { toNumber: () => 77.5946 },
      defaultDeliveryRadiusKm: { toNumber: () => 7.5 },
      operatingHours,
      paymentSettings: {
        online: { enabled: true, guestsEnabled: false },
      },
      deliveryZones: [],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/metadata/outlets/BLR-01")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.findFirst).toHaveBeenCalledWith({
      where: {
        code: "BLR-01",
        market: "IN",
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
        market: true,
        city: true,
        address: true,
        postalCode: true,
        timezone: true,
        latitude: true,
        longitude: true,
        defaultDeliveryRadiusKm: true,
        operatingHours: true,
        paymentSettings: true,
        deliveryZones: {
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            type: true,
            code: true,
            name: true,
            radiusKm: true,
            polygon: true,
            feeMinor: true,
            minimumOrderMinor: true,
            estimatedMinutes: true,
            sortOrder: true,
            isDefault: true,
          },
        },
      },
    });
    expect(response.body).toEqual({
      data: {
        id: "33333333-3333-3333-3333-333333333333",
        code: "BLR-01",
        name: "Bangalore Outlet",
        market: "IN",
        city: "Bangalore",
        address: "1 MG Road",
        postalCode: "560001",
        timezone: "Asia/Kolkata",
        latitude: 12.9716,
        longitude: 77.5946,
        defaultDeliveryRadiusKm: 7.5,
        operatingHours,
        paymentSettings: {
          online: { enabled: true, guestsEnabled: false },
          cod: { enabled: false, guestsEnabled: false },
          payAtPickup: { enabled: false, guestsEnabled: false },
        },
        deliveryZones: [],
      },
    });
  });

  it("returns outlet status for validity checks", async () => {
    dbMocks.findFirst.mockResolvedValue({
      code: "BLR-01",
      isActive: true,
      timezone: "Asia/Kolkata",
      operatingHours,
      orderingOverride: null,
      orderingOverrideUntil: null,
      updatedAt: new Date("2026-05-17T09:00:00.000Z"),
      deliveryZones: [{ id: "44444444-4444-4444-4444-444444444444" }],
      kitchens: [
        {
          acceptsInstant: true,
          menuItems: [
            {
              isDeliveryAvailable: true,
              isPickupAvailable: false,
            },
          ],
        },
      ],
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/metadata/outlets/BLR-01/status")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(dbMocks.findFirst).toHaveBeenCalledWith({
      where: { code: "BLR-01", market: "IN" },
      select: {
        code: true,
        isActive: true,
        timezone: true,
        operatingHours: true,
        orderingOverride: true,
        orderingOverrideUntil: true,
        updatedAt: true,
        deliveryZones: {
          where: { isActive: true },
          select: { id: true },
          take: 1,
        },
        kitchens: {
          where: {
            isActive: true,
            status: "open",
            isAcceptingOrders: true,
          },
          select: {
            acceptsInstant: true,
            menuItems: {
              where: { isActive: true, isAvailable: true },
              select: {
                isDeliveryAvailable: true,
                isPickupAvailable: true,
              },
              take: 25,
            },
          },
        },
      },
    });
    expect(response.body).toEqual({
      data: expect.objectContaining({
        code: "BLR-01",
        active: true,
        open: true,
        deliveryAvailable: true,
        pickupAvailable: false,
        updatedAt: "2026-05-17T09:00:00.000Z",
        availability: expect.objectContaining({
          open: true,
          instantOrderingOpen: true,
          preorderOrderingOpen: true,
          reason: "open",
          source: "schedule",
          timezone: "Asia/Kolkata",
        }),
      }),
    });
  });
});
