import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const dbMocks = vi.hoisted(() => ({
  promoCodeFindMany: vi.fn(),
  promoCodeFindFirst: vi.fn(),
  promoCodeCreate: vi.fn(),
  transaction: vi.fn(),
}));

const promoHelperMocks = vi.hoisted(() => ({
  ensureUniquePromoCode: vi.fn(),
  requireOutlet: vi.fn(),
  requireBrand: vi.fn(),
  writeAuditLog: vi.fn(),
  toPromoCodeDto: vi.fn(),
  promoInclude: vi.fn(() => ({})),
  compactPayload: vi.fn((value: unknown) => value),
}));

vi.mock("@repo/db", () => ({
  prisma: {
    promoCode: {
      findMany: dbMocks.promoCodeFindMany,
      findFirst: dbMocks.promoCodeFindFirst,
      create: dbMocks.promoCodeCreate,
    },
    $transaction: dbMocks.transaction,
  },
}));

vi.mock("@/modules/superadmin/promotions/promotions.service.js", () => ({
  ensureUniquePromoCode: promoHelperMocks.ensureUniquePromoCode,
  requireOutlet: promoHelperMocks.requireOutlet,
  requireBrand: promoHelperMocks.requireBrand,
  writeAuditLog: promoHelperMocks.writeAuditLog,
  toPromoCodeDto: promoHelperMocks.toPromoCodeDto,
  promoInclude: promoHelperMocks.promoInclude,
  compactPayload: promoHelperMocks.compactPayload,
  // Unused by the paths under test but exported by the real module.
  mergePromoPatch: vi.fn(),
  validateMergedPromoCode: vi.fn(),
}));

const authorization = createAuthorizationContext();
const market = "IN" as const;

async function importService() {
  vi.resetModules();
  return import("@/modules/superadmin/club/club.service.js");
}

describe("createSuperAdminClubOffer", () => {
  beforeEach(() => {
    Object.values(dbMocks).forEach((mock) => mock.mockReset());
    Object.values(promoHelperMocks).forEach((mock) => mock.mockReset());
    promoHelperMocks.promoInclude.mockReturnValue({});
    promoHelperMocks.compactPayload.mockImplementation((value) => value);
    promoHelperMocks.requireOutlet.mockResolvedValue(null);
    promoHelperMocks.toPromoCodeDto.mockImplementation((row) => row);
    // Run the transaction callback against a tx whose create echoes its data.
    dbMocks.transaction.mockImplementation(
      async (callback: (tx: unknown) => unknown) =>
        callback({
          promoCode: {
            create: dbMocks.promoCodeCreate,
          },
        }),
    );
    dbMocks.promoCodeCreate.mockImplementation(
      async (args: { data: Record<string, unknown> }) => ({
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        ...args.data,
      }),
    );
  });

  it("forces clubVisible to true even when the body says false", async () => {
    const { createSuperAdminClubOffer } = await importService();

    await createSuperAdminClubOffer({
      authorization,
      market,
      input: {
        code: "CLUB5",
        type: "promo",
        name: "Members 5+",
        discountType: "percentage",
        percentageBasisPoints: 1_000,
        clubMinOrders: 5,
        // Attempt to opt out of club visibility — must be ignored.
        clubVisible: false,
      },
    });

    expect(dbMocks.promoCodeCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          code: "CLUB5",
          market: "IN",
          clubVisible: true,
          clubMinOrders: 5,
        }),
      }),
    );
  });

  it("writes a club create audit entry", async () => {
    const { createSuperAdminClubOffer } = await importService();

    await createSuperAdminClubOffer({
      authorization,
      market,
      input: {
        code: "CLUB5",
        type: "promo",
        name: "Members 5+",
        discountType: "percentage",
        percentageBasisPoints: 1_000,
      },
      requestId: "req-123",
    });

    expect(promoHelperMocks.writeAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        module: "superadmin-club",
        action: "CREATE_CLUB_OFFER",
        market: "IN",
        requestId: "req-123",
      }),
    );
  });
});

describe("listSuperAdminClubOffers", () => {
  beforeEach(() => {
    Object.values(dbMocks).forEach((mock) => mock.mockReset());
    Object.values(promoHelperMocks).forEach((mock) => mock.mockReset());
    promoHelperMocks.promoInclude.mockReturnValue({});
    promoHelperMocks.toPromoCodeDto.mockImplementation((row) => row);
  });

  it("lists only club-visible offers scoped to the market or global", async () => {
    dbMocks.promoCodeFindMany.mockResolvedValue([]);
    const { listSuperAdminClubOffers } = await importService();

    await listSuperAdminClubOffers(market);

    expect(dbMocks.promoCodeFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          clubVisible: true,
          OR: [{ market: "IN" }, { market: null }],
        },
      }),
    );
  });
});
