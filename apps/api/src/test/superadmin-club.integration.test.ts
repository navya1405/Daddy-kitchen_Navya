import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
  listSuperAdminClubOffers: vi.fn(),
  createSuperAdminClubOffer: vi.fn(),
  updateSuperAdminClubOffer: vi.fn(),
  deactivateSuperAdminClubOffer: vi.fn(),
}));

vi.mock("@/modules/auth/authorization.service.js", () => ({
  readAuthorizationContext: authorizationMocks.readAuthorizationContext,
}));

vi.mock("@/modules/superadmin/club/club.service.js", () => ({
  listSuperAdminClubOffers: serviceMocks.listSuperAdminClubOffers,
  createSuperAdminClubOffer: serviceMocks.createSuperAdminClubOffer,
  updateSuperAdminClubOffer: serviceMocks.updateSuperAdminClubOffer,
  deactivateSuperAdminClubOffer: serviceMocks.deactivateSuperAdminClubOffer,
}));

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

const offerId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const outletId = "33333333-3333-4333-8333-333333333333";

const clubOffer = {
  id: offerId,
  code: "CLUB5",
  type: "promo",
  name: "Members 5+",
  description: null,
  organizationName: null,
  discountType: "percentage",
  amountMinor: null,
  percentageBasisPoints: 1_000,
  maxDiscountMinor: 500,
  minimumOrderMinor: null,
  usageLimit: null,
  perUserLimit: null,
  market: "IN",
  outletId: null,
  outletName: null,
  brandId: null,
  brandName: null,
  validFrom: "2026-06-01T00:00:00.000Z",
  validTo: null,
  isActive: true,
  clubVisible: true,
  clubTag: "Members only",
  clubMinOrders: 5,
  clubMaxOrders: null,
  stats: { redemptionCount: 0, totalDiscountMinor: 0, revenueMinor: 0 },
  createdAt: "2026-06-01T00:00:00.000Z",
  updatedAt: "2026-06-01T00:00:00.000Z",
};

describe("superadmin club routes", () => {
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
      "/api/v1/superadmin/club/offers",
    );

    expect(response.status).toBe(403);
    expect(serviceMocks.listSuperAdminClubOffers).not.toHaveBeenCalled();
  });

  it("lists club offers for the request market", async () => {
    serviceMocks.listSuperAdminClubOffers.mockResolvedValue([clubOffer]);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/superadmin/club/offers")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [clubOffer] });
    expect(serviceMocks.listSuperAdminClubOffers).toHaveBeenCalledWith("IN");
  });

  it("creates a club offer for the request market", async () => {
    serviceMocks.createSuperAdminClubOffer.mockResolvedValue(clubOffer);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/club/offers")
      .set("x-dk-market", "IN")
      .send({
        code: "club5",
        type: "promo",
        name: "Members 5+",
        discountType: "percentage",
        percentageBasisPoints: 1_000,
        clubTag: "Members only",
        clubMinOrders: 5,
        outletId,
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: clubOffer });
    expect(serviceMocks.createSuperAdminClubOffer).toHaveBeenCalledWith(
      expect.objectContaining({
        authorization: superAdmin,
        market: "IN",
        input: expect.objectContaining({
          code: "CLUB5",
          clubMinOrders: 5,
          outletId,
        }),
      }),
    );
  });

  it("rejects a club offer whose window has max below min", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post("/api/v1/superadmin/club/offers")
      .set("x-dk-market", "IN")
      .send({
        code: "BADWINDOW",
        type: "promo",
        name: "Bad window",
        discountType: "percentage",
        percentageBasisPoints: 1_000,
        clubMinOrders: 5,
        clubMaxOrders: 2,
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(serviceMocks.createSuperAdminClubOffer).not.toHaveBeenCalled();
  });

  it("updates a club offer", async () => {
    serviceMocks.updateSuperAdminClubOffer.mockResolvedValue(clubOffer);

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .patch(`/api/v1/superadmin/club/offers/${offerId}`)
      .set("x-dk-market", "IN")
      .send({ clubTag: "VIP only" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: clubOffer });
    expect(serviceMocks.updateSuperAdminClubOffer).toHaveBeenCalledWith(
      expect.objectContaining({
        market: "IN",
        id: offerId,
        input: expect.objectContaining({ clubTag: "VIP only" }),
      }),
    );
  });

  it("deactivates a club offer", async () => {
    serviceMocks.deactivateSuperAdminClubOffer.mockResolvedValue({
      ...clubOffer,
      isActive: false,
    });

    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .post(`/api/v1/superadmin/club/offers/${offerId}/deactivate`)
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    expect(response.body.data.isActive).toBe(false);
    expect(serviceMocks.deactivateSuperAdminClubOffer).toHaveBeenCalledWith(
      expect.objectContaining({ market: "IN", id: offerId }),
    );
  });
});
