import { prisma, type Market } from "@repo/db";
import type {
  AdminCreateOfferInput,
  AdminOfferDto,
  AdminUpdateOfferInput,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";

type OfferWithOutlet = {
  id: string;
  imageUrl: string;
  clickUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  outlet: {
    market: Market;
  };
};

const DRAFT_OFFER_IMAGE_URL = "https://placeholder.invalid/offer-draft";

export async function listAdminOffers(
  authorization: AuthorizationContext,
  market: Market,
): Promise<AdminOfferDto[]> {
  const outletIds = getAccessibleOutletIds(authorization);

  const offers = await prisma.outletOffer.findMany({
    where: {
      outletId: { in: outletIds },
      outlet: { market },
    },
    include: { outlet: { select: { market: true } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return offers.map(toAdminOfferDto);
}

export async function createAdminOffer(
  authorization: AuthorizationContext,
  market: Market,
  input: AdminCreateOfferInput,
): Promise<AdminOfferDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireAccessibleOutlet(outletId, market);

  const isDraft = !input.imageUrl;
  const isActive = isDraft ? false : (input.isActive ?? true);

  const offer = await prisma.outletOffer.create({
    data: {
      outletId,
      imageUrl: input.imageUrl ?? DRAFT_OFFER_IMAGE_URL,
      clickUrl: input.linkUrl ?? null,
      sortOrder: input.displayOrder ?? 0,
      isActive,
      createdByUserId: authorization.user.id,
      updatedByUserId: authorization.user.id,
    },
    include: { outlet: { select: { market: true } } },
  });

  return toAdminOfferDto(offer);
}

export async function updateAdminOffer(
  authorization: AuthorizationContext,
  market: Market,
  id: string,
  input: AdminUpdateOfferInput,
): Promise<AdminOfferDto> {
  await requireAdminOffer(authorization, market, id);

  const offer = await prisma.outletOffer.update({
    where: { id },
    data: {
      imageUrl: input.imageUrl ?? undefined,
      clickUrl: input.linkUrl === undefined ? undefined : input.linkUrl,
      sortOrder: input.displayOrder ?? undefined,
      isActive: input.isActive ?? undefined,
      updatedByUserId: authorization.user.id,
    },
    include: { outlet: { select: { market: true } } },
  });

  return toAdminOfferDto(offer);
}

export async function deleteAdminOffer(
  authorization: AuthorizationContext,
  market: Market,
  id: string,
): Promise<{ success: true }> {
  await requireAdminOffer(authorization, market, id);

  await prisma.withUser(authorization.user.id).outletOffer.delete({
    where: { id },
  });

  return { success: true };
}

async function requireAdminOffer(
  authorization: AuthorizationContext,
  market: Market,
  id: string,
) {
  const outletIds = getAccessibleOutletIds(authorization);
  const offer = await prisma.outletOffer.findFirst({
    where: {
      id,
      outletId: { in: outletIds },
      outlet: { market },
    },
    select: { id: true },
  });

  if (!offer) {
    throw new NotFoundError("Offer not found for this outlet.");
  }

  return offer;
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

function toAdminOfferDto(offer: OfferWithOutlet): AdminOfferDto {
  return {
    id: offer.id,
    imageUrl: offer.imageUrl,
    linkUrl: offer.clickUrl,
    displayOrder: offer.sortOrder,
    isActive: offer.isActive,
    market: offer.outlet.market,
    createdAt: offer.createdAt.toISOString(),
    updatedAt: offer.updatedAt.toISOString(),
  };
}
