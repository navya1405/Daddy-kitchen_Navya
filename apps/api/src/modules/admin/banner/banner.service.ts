import { prisma, type Market } from "@repo/db";
import type {
  AdminBannerDto,
  AdminCreateBannerInput,
  AdminUpdateBannerInput,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";

type BannerWithOutlet = {
  id: string;
  title: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  clickUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  outlet: {
    market: Market;
  };
};

export async function listAdminBanners(
  authorization: AuthorizationContext,
  market: Market,
): Promise<AdminBannerDto[]> {
  const outletIds = getAccessibleOutletIds(authorization);

  const banners = await prisma.outletBanner.findMany({
    where: {
      outletId: { in: outletIds },
      outlet: { market },
    },
    include: { outlet: { select: { market: true } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return banners.map(toAdminBannerDto);
}

const DRAFT_BANNER_IMAGE_URL = "https://placeholder.invalid/banner-draft";

export async function createAdminBanner(
  authorization: AuthorizationContext,
  market: Market,
  input: AdminCreateBannerInput,
): Promise<AdminBannerDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireAccessibleOutlet(outletId, market);

  const isDraft = !input.imageUrl;
  const isActive = isDraft ? false : (input.isActive ?? true);

  const banner = await prisma.outletBanner.create({
    data: {
      outletId,
      placement: "home_hero",
      status: isActive ? "published" : "draft",
      title: input.title ?? null,
      imageUrl: input.imageUrl ?? DRAFT_BANNER_IMAGE_URL,
      mobileImageUrl: input.mobileImageUrl ?? null,
      clickUrl: input.linkUrl ?? null,
      sortOrder: input.displayOrder ?? 0,
      isActive,
      createdByUserId: authorization.user.id,
      updatedByUserId: authorization.user.id,
    },
    include: { outlet: { select: { market: true } } },
  });

  return toAdminBannerDto(banner);
}

export async function updateAdminBanner(
  authorization: AuthorizationContext,
  market: Market,
  id: string,
  input: AdminUpdateBannerInput,
): Promise<AdminBannerDto> {
  await requireAdminBanner(authorization, market, id);

  const banner = await prisma.outletBanner.update({
    where: { id },
    data: {
      title: input.title === undefined ? undefined : input.title,
      imageUrl: input.imageUrl ?? undefined,
      mobileImageUrl:
        input.mobileImageUrl === undefined ? undefined : input.mobileImageUrl,
      clickUrl: input.linkUrl === undefined ? undefined : input.linkUrl,
      sortOrder: input.displayOrder ?? undefined,
      isActive: input.isActive ?? undefined,
      updatedByUserId: authorization.user.id,
    },
    include: { outlet: { select: { market: true } } },
  });

  return toAdminBannerDto(banner);
}

export async function deleteAdminBanner(
  authorization: AuthorizationContext,
  market: Market,
  id: string,
): Promise<{ success: true }> {
  await requireAdminBanner(authorization, market, id);

  await prisma.withUser(authorization.user.id).outletBanner.delete({
    where: { id },
  });

  return { success: true };
}

async function requireAdminBanner(
  authorization: AuthorizationContext,
  market: Market,
  id: string,
) {
  const outletIds = getAccessibleOutletIds(authorization);
  const banner = await prisma.outletBanner.findFirst({
    where: {
      id,
      outletId: { in: outletIds },
      outlet: { market },
    },
    select: { id: true },
  });

  if (!banner) {
    throw new NotFoundError("Banner not found for this outlet.");
  }

  return banner;
}

async function requireAccessibleOutlet(outletId: string, market: Market) {
  const outlet = await prisma.outlet.findFirst({
    where: { id: outletId, market },
    select: { id: true },
  });

  if (!outlet) {
    throw new NotFoundError("Outlet not found for this market.");
  }

  return outlet;
}

function getAccessibleOutletIds(authorization: AuthorizationContext) {
  resolveAdminOutletId(authorization);

  return authorization.accessibleOutlets.map((outlet) => outlet.id);
}

function toAdminBannerDto(banner: BannerWithOutlet): AdminBannerDto {
  return {
    id: banner.id,
    title: banner.title,
    imageUrl: banner.imageUrl,
    mobileImageUrl: banner.mobileImageUrl,
    linkUrl: banner.clickUrl,
    displayOrder: banner.sortOrder,
    isActive: banner.isActive,
    market: banner.outlet.market,
    createdAt: banner.createdAt.toISOString(),
    updatedAt: banner.updatedAt.toISOString(),
  };
}
