import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuthorizationContext } from "@/test/fixtures.js";

const dbMocks = vi.hoisted(() => ({
  outletBannerCreate: vi.fn(),
  outletBannerDelete: vi.fn(),
  outletBannerFindFirst: vi.fn(),
  outletBannerFindMany: vi.fn(),
  outletBannerUpdate: vi.fn(),
  outletFindFirst: vi.fn(),
  withUser: vi.fn(),
}));

vi.mock("@repo/db", () => ({
  prisma: {
    outlet: {
      findFirst: dbMocks.outletFindFirst,
    },
    outletBanner: {
      create: dbMocks.outletBannerCreate,
      findFirst: dbMocks.outletBannerFindFirst,
      findMany: dbMocks.outletBannerFindMany,
      update: dbMocks.outletBannerUpdate,
    },
    withUser: dbMocks.withUser,
  },
}));

describe("admin banner service", () => {
  const authorization = createAuthorizationContext({
    hasAdminAccess: true,
    hasSuperAdminAccess: false,
    isGlobalSuperAdmin: false,
    accessibleOutlets: [
      {
        id: "33333333-3333-3333-3333-333333333333",
        code: "LDN-01",
        name: "London Outlet",
        city: "London",
      },
    ],
  });

  const bannerRow = {
    id: "77777777-7777-4777-8777-777777777777",
    title: "Summer Specials",
    imageUrl: "https://cdn.example.com/uk/public/banner/hero.jpg",
    mobileImageUrl: "https://cdn.example.com/uk/public/banner-mobile/hero.jpg",
    clickUrl: "https://uk.example.com/offers",
    sortOrder: 10,
    isActive: true,
    createdAt: new Date("2026-05-10T10:00:00.000Z"),
    updatedAt: new Date("2026-05-10T10:00:00.000Z"),
    outlet: {
      market: "UK",
    },
  };

  beforeEach(() => {
    vi.resetModules();
    dbMocks.outletBannerCreate.mockReset();
    dbMocks.outletBannerDelete.mockReset();
    dbMocks.outletBannerFindFirst.mockReset();
    dbMocks.outletBannerFindMany.mockReset();
    dbMocks.outletBannerUpdate.mockReset();
    dbMocks.outletFindFirst.mockReset();
    dbMocks.withUser.mockReset();

    dbMocks.withUser.mockReturnValue({
      outletBanner: {
        delete: dbMocks.outletBannerDelete,
      },
    });
  });

  it("lists banners scoped to accessible outlets and market", async () => {
    dbMocks.outletBannerFindMany.mockResolvedValue([bannerRow]);

    const { listAdminBanners } =
      await import("@/modules/admin/banner/banner.service.js");

    await expect(listAdminBanners(authorization, "UK")).resolves.toEqual([
      {
        id: "77777777-7777-4777-8777-777777777777",
        title: "Summer Specials",
        imageUrl: "https://cdn.example.com/uk/public/banner/hero.jpg",
        mobileImageUrl:
          "https://cdn.example.com/uk/public/banner-mobile/hero.jpg",
        linkUrl: "https://uk.example.com/offers",
        displayOrder: 10,
        isActive: true,
        market: "UK",
        createdAt: "2026-05-10T10:00:00.000Z",
        updatedAt: "2026-05-10T10:00:00.000Z",
      },
    ]);

    expect(dbMocks.outletBannerFindMany).toHaveBeenCalledWith({
      where: {
        outletId: { in: ["33333333-3333-3333-3333-333333333333"] },
        outlet: { market: "UK" },
      },
      include: { outlet: { select: { market: true } } },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
  });

  it("creates a banner for the admin outlet", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-3333-3333-333333333333",
    });
    dbMocks.outletBannerCreate.mockResolvedValue(bannerRow);

    const { createAdminBanner } =
      await import("@/modules/admin/banner/banner.service.js");

    await expect(
      createAdminBanner(authorization, "UK", {
        imageUrl: "https://cdn.example.com/uk/public/banner/hero.jpg",
        mobileImageUrl:
          "https://cdn.example.com/uk/public/banner-mobile/hero.jpg",
        linkUrl: "https://uk.example.com/offers",
        displayOrder: 10,
        isActive: true,
      }),
    ).resolves.toMatchObject({
      id: "77777777-7777-4777-8777-777777777777",
      linkUrl: "https://uk.example.com/offers",
      displayOrder: 10,
      market: "UK",
    });

    expect(dbMocks.outletBannerCreate).toHaveBeenCalledWith({
      data: {
        outletId: "33333333-3333-3333-3333-333333333333",
        placement: "home_hero",
        status: "published",
        title: null,
        imageUrl: "https://cdn.example.com/uk/public/banner/hero.jpg",
        mobileImageUrl:
          "https://cdn.example.com/uk/public/banner-mobile/hero.jpg",
        clickUrl: "https://uk.example.com/offers",
        sortOrder: 10,
        isActive: true,
        createdByUserId: authorization.user.id,
        updatedByUserId: authorization.user.id,
      },
      include: { outlet: { select: { market: true } } },
    });
  });

  it("creates a draft banner with placeholder image when imageUrl is omitted", async () => {
    dbMocks.outletFindFirst.mockResolvedValue({
      id: "33333333-3333-3333-3333-333333333333",
    });
    dbMocks.outletBannerCreate.mockResolvedValue({
      ...bannerRow,
      imageUrl: "https://placeholder.invalid/banner-draft",
      isActive: false,
    });

    const { createAdminBanner } =
      await import("@/modules/admin/banner/banner.service.js");

    await createAdminBanner(authorization, "UK", {
      linkUrl: null,
      displayOrder: 0,
      isActive: false,
    });

    expect(dbMocks.outletBannerCreate).toHaveBeenCalledWith({
      data: {
        outletId: "33333333-3333-3333-3333-333333333333",
        placement: "home_hero",
        status: "draft",
        title: null,
        imageUrl: "https://placeholder.invalid/banner-draft",
        mobileImageUrl: null,
        clickUrl: null,
        sortOrder: 0,
        isActive: false,
        createdByUserId: authorization.user.id,
        updatedByUserId: authorization.user.id,
      },
      include: { outlet: { select: { market: true } } },
    });
  });

  it("updates an accessible banner", async () => {
    dbMocks.outletBannerFindFirst.mockResolvedValue({
      id: "77777777-7777-4777-8777-777777777777",
    });
    dbMocks.outletBannerUpdate.mockResolvedValue({
      ...bannerRow,
      isActive: false,
    });

    const { updateAdminBanner } =
      await import("@/modules/admin/banner/banner.service.js");

    await expect(
      updateAdminBanner(
        authorization,
        "UK",
        "77777777-7777-4777-8777-777777777777",
        { isActive: false },
      ),
    ).resolves.toMatchObject({ isActive: false });

    expect(dbMocks.outletBannerFindFirst).toHaveBeenCalledWith({
      where: {
        id: "77777777-7777-4777-8777-777777777777",
        outletId: { in: ["33333333-3333-3333-3333-333333333333"] },
        outlet: { market: "UK" },
      },
      select: { id: true },
    });
    expect(dbMocks.outletBannerUpdate).toHaveBeenCalledWith({
      where: { id: "77777777-7777-4777-8777-777777777777" },
      data: {
        title: undefined,
        imageUrl: undefined,
        mobileImageUrl: undefined,
        clickUrl: undefined,
        sortOrder: undefined,
        isActive: false,
        updatedByUserId: authorization.user.id,
      },
      include: { outlet: { select: { market: true } } },
    });
  });

  it("soft deletes an accessible banner with the current user", async () => {
    dbMocks.outletBannerFindFirst.mockResolvedValue({
      id: "77777777-7777-4777-8777-777777777777",
    });
    dbMocks.outletBannerDelete.mockResolvedValue(bannerRow);

    const { deleteAdminBanner } =
      await import("@/modules/admin/banner/banner.service.js");

    await expect(
      deleteAdminBanner(
        authorization,
        "UK",
        "77777777-7777-4777-8777-777777777777",
      ),
    ).resolves.toEqual({ success: true });

    expect(dbMocks.withUser).toHaveBeenCalledWith(authorization.user.id);
    expect(dbMocks.outletBannerDelete).toHaveBeenCalledWith({
      where: { id: "77777777-7777-4777-8777-777777777777" },
    });
  });
});
