import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  promoCodeFindMany: vi.fn(),
  orderCount: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@repo/db", () => ({
  runWithPrismaContext: (_context: unknown, callback: () => unknown) =>
    callback(),
  prisma: {
    promoCode: {
      findMany: dbMocks.promoCodeFindMany,
    },
    order: {
      count: dbMocks.orderCount,
    },
  },
}));

const customer = createAuthorizationContext({
  hasAdminAccess: false,
  hasSuperAdminAccess: false,
  isGlobalSuperAdmin: false,
});

function offerRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    code: "CLUB10",
    name: "Members 10% off",
    description: "A little something for the club.",
    clubTag: "Members only",
    discountType: "percentage",
    amountMinor: null,
    percentageBasisPoints: 1_000,
    maxDiscountMinor: 500,
    minimumOrderMinor: 2_000,
    validTo: new Date("2026-12-31T00:00:00.000Z"),
    ...overrides,
  };
}

describe("GET /club/offers", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    dbMocks.promoCodeFindMany.mockReset();
    dbMocks.orderCount.mockReset();
    dbMocks.promoCodeFindMany.mockResolvedValue([]);
    dbMocks.orderCount.mockResolvedValue(0);
  });

  it("returns offers mapped to the customer-facing club DTO", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(customer);
    dbMocks.orderCount.mockResolvedValue(3);
    dbMocks.promoCodeFindMany.mockResolvedValue([offerRow()]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/club/offers")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        offers: [
          {
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            code: "CLUB10",
            name: "Members 10% off",
            description: "A little something for the club.",
            clubTag: "Members only",
            discountType: "percentage",
            amountMinor: null,
            percentageBasisPoints: 1_000,
            maxDiscountMinor: 500,
            minimumOrderMinor: 2_000,
            validTo: "2026-12-31T00:00:00.000Z",
          },
        ],
      },
    });
  });

  it("targets offers to the signed-in customer's confirmed-order count", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(customer);
    dbMocks.orderCount.mockResolvedValue(3);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/club/offers")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(dbMocks.orderCount).toHaveBeenCalledWith({
      where: {
        userId: customer.user.id,
        market: "IN",
        status: { in: expect.arrayContaining(["confirmed", "completed"]) },
      },
    });
    // The audience window is filtered against the live order count (3).
    expect(dbMocks.promoCodeFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          clubVisible: true,
          isActive: true,
          AND: expect.arrayContaining([
            { OR: [{ clubMinOrders: null }, { clubMinOrders: { lte: 3 } }] },
            { OR: [{ clubMaxOrders: null }, { clubMaxOrders: { gte: 3 } }] },
          ]),
        }),
      }),
    );
  });

  it("treats guests as zero confirmed orders without counting", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/club/offers")
      .set("x-dk-market", "UK");

    expect(response.status).toBe(200);
    expect(dbMocks.orderCount).not.toHaveBeenCalled();
    expect(dbMocks.promoCodeFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { OR: [{ clubMinOrders: null }, { clubMinOrders: { lte: 0 } }] },
            { OR: [{ clubMaxOrders: null }, { clubMaxOrders: { gte: 0 } }] },
          ]),
        }),
      }),
    );
  });

  it("scopes the query to the request market (active, in-window, validity)", async () => {
    authorizationMocks.readAuthorizationContext.mockResolvedValue(null);

    const { createApp } = await import("@/app.js");
    await request(createApp())
      .get("/api/v1/club/offers")
      .set("x-dk-market", "IN");

    const where = dbMocks.promoCodeFindMany.mock.calls[0]?.[0]?.where;
    expect(where).toMatchObject({
      deletedAt: null,
      clubVisible: true,
      isActive: true,
    });
    expect(where.AND).toContainEqual({ OR: [{ market: null }, { market: "IN" }] });
    expect(where.AND).toContainEqual(
      expect.objectContaining({
        OR: expect.arrayContaining([{ validTo: null }]),
      }),
    );
  });
});
