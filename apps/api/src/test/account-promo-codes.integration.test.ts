import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const authorizationMocks = vi.hoisted(() => ({
  readAuthorizationContext: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  promoCodeFindMany: vi.fn(),
  promoUsageGroupBy: vi.fn(),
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
    promoUsage: {
      groupBy: dbMocks.promoUsageGroupBy,
    },
  },
}));

const customer = createAuthorizationContext({
  hasAdminAccess: false,
  hasSuperAdminAccess: false,
  isGlobalSuperAdmin: false,
});

describe("GET /account/promo-codes — club exclusion regression", () => {
  beforeEach(() => {
    vi.resetModules();
    authorizationMocks.readAuthorizationContext.mockReset();
    dbMocks.promoCodeFindMany.mockReset();
    dbMocks.promoUsageGroupBy.mockReset();
    authorizationMocks.readAuthorizationContext.mockResolvedValue(customer);
    dbMocks.promoCodeFindMany.mockResolvedValue([]);
    dbMocks.promoUsageGroupBy.mockResolvedValue([]);
  });

  it("excludes club offers from the auto-listed customer coupons", async () => {
    const { createApp } = await import("@/app.js");
    const response = await request(createApp())
      .get("/api/v1/account/promo-codes")
      .set("x-dk-market", "IN");

    expect(response.status).toBe(200);
    // Club codes are copied manually from /club, never surfaced here.
    expect(dbMocks.promoCodeFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ clubVisible: false }),
      }),
    );
  });
});
