import { beforeEach, describe, expect, it, vi } from "vitest";

const delegateNames = [
  "menuItem",
  "category",
  "brand",
  "outlet",
  "kitchen",
  "deliveryZone",
  "outletBanner",
  "promoCode",
  "giftCard",
  "savedAddress",
  "staffProfile",
  "deliveryPartnerProfile",
  "mediaAsset",
  "userMembership",
] as const;

const configMocks = vi.hoisted(() => ({
  readEnv: vi.fn(),
  resolveSoftDeleteRetentionPolicy: vi.fn(),
}));

const dbMocks = vi.hoisted(() => {
  const names = [
    "menuItem",
    "category",
    "brand",
    "outlet",
    "kitchen",
    "deliveryZone",
    "outletBanner",
    "promoCode",
    "giftCard",
    "savedAddress",
    "staffProfile",
    "deliveryPartnerProfile",
    "mediaAsset",
    "userMembership",
  ] as const;
  const delegates = Object.fromEntries(
    names.map((name) => [
      name,
      {
        findMany: vi.fn(),
        delete: vi.fn(),
      },
    ]),
  );

  return {
    delegates,
    userFindMany: vi.fn(),
    userUpdate: vi.fn(),
    customerProfileUpdateMany: vi.fn(),
  };
});

const loggerMocks = vi.hoisted(() => ({
  debug: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

vi.mock("@repo/config", () => ({
  readEnv: configMocks.readEnv,
  resolveSoftDeleteRetentionPolicy:
    configMocks.resolveSoftDeleteRetentionPolicy,
}));

vi.mock("@repo/db", () => ({
  prisma: {
    $unfiltered: {
      ...dbMocks.delegates,
      user: {
        findMany: dbMocks.userFindMany,
        update: dbMocks.userUpdate,
      },
      customerProfile: {
        updateMany: dbMocks.customerProfileUpdateMany,
      },
    },
  },
}));

vi.mock("@/lib/logger.js", () => ({
  logger: loggerMocks,
}));

describe("soft-delete retention", () => {
  beforeEach(() => {
    vi.resetModules();

    configMocks.readEnv.mockReset();
    configMocks.resolveSoftDeleteRetentionPolicy.mockReset();
    dbMocks.userFindMany.mockReset();
    dbMocks.userUpdate.mockReset();
    dbMocks.customerProfileUpdateMany.mockReset();
    loggerMocks.debug.mockReset();
    loggerMocks.error.mockReset();
    loggerMocks.info.mockReset();

    for (const delegate of Object.values(dbMocks.delegates)) {
      delegate.findMany.mockReset();
      delegate.delete.mockReset();
      delegate.findMany.mockResolvedValue([]);
      delegate.delete.mockResolvedValue({});
    }

    configMocks.resolveSoftDeleteRetentionPolicy.mockReturnValue({
      market: "UK",
      purgeAfterDays: 90,
      anonymizeAfterDays: 30,
    });
    dbMocks.userFindMany.mockResolvedValue([]);
    dbMocks.customerProfileUpdateMany.mockResolvedValue({ count: 0 });
  });

  it("anonymizes expired tier C rows and purges unreferenced tier B rows", async () => {
    dbMocks.userFindMany.mockResolvedValue([
      { id: "11111111-1111-1111-1111-111111111111" },
    ]);
    dbMocks.customerProfileUpdateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 2 });
    dbMocks.delegates.menuItem!.findMany.mockResolvedValue([
      { id: "22222222-2222-2222-2222-222222222222" },
    ]);
    dbMocks.delegates.category!.findMany.mockResolvedValue([
      { id: "33333333-3333-3333-3333-333333333333" },
    ]);
    dbMocks.delegates.category!.delete.mockRejectedValue(
      new Error("referenced"),
    );

    const { runSoftDeleteRetention } =
      await import("@/modules/retention/soft-delete-retention.js");
    const now = new Date("2026-05-07T12:00:00.000Z");

    await expect(runSoftDeleteRetention("UK", now)).resolves.toEqual({
      market: "UK",
      anonymizedUsers: 1,
      anonymizedCustomerProfiles: 2,
      purgedRows: 1,
      retainedRows: 1,
    });

    expect(dbMocks.userFindMany).toHaveBeenCalledWith({
      where: {
        deletedAt: { lt: new Date("2026-04-07T12:00:00.000Z") },
        anonymizedAt: null,
      },
      select: { id: true },
      orderBy: { deletedAt: "asc" },
      take: 100,
    });
    expect(dbMocks.userUpdate).toHaveBeenCalledWith({
      where: { id: "11111111-1111-1111-1111-111111111111" },
      data: {
        name: "Deleted user",
        email:
          "deleted+11111111-1111-1111-1111-111111111111@daddyskitchen.invalid",
        emailVerified: false,
        image: null,
        anonymizedAt: now,
      },
    });
    expect(dbMocks.delegates.menuItem!.delete).toHaveBeenCalledWith({
      where: { id: "22222222-2222-2222-2222-222222222222" },
    });
    expect(loggerMocks.debug).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "soft_delete.retention.purge_retained",
        model: "category",
        entityId: "33333333-3333-3333-3333-333333333333",
      }),
      "soft_delete.retention.purge_retained",
    );
  });
});
