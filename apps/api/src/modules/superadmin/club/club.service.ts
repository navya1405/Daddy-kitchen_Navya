import { prisma, type Market } from "@repo/db";
import type {
  AdminPromoCodeDto,
  AdminUpdatePromoCodeInput,
  SuperAdminCreatePromoCodeInput,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import {
  compactPayload,
  ensureUniquePromoCode,
  mergePromoPatch,
  promoInclude,
  requireBrand,
  requireOutlet,
  toPromoCodeDto,
  validateMergedPromoCode,
  writeAuditLog,
  type PromoCodeRow,
} from "@/modules/superadmin/promotions/promotions.service.js";

const CLUB_AUDIT_MODULE = "superadmin-club";

async function requireClubOffer(
  market: Market,
  id: string,
): Promise<PromoCodeRow> {
  const row = await prisma.promoCode.findFirst({
    where: { id, clubVisible: true, OR: [{ market }, { market: null }] },
    include: promoInclude(),
  });

  if (!row) throw new NotFoundError("Club offer not found.");
  return row;
}

export async function listSuperAdminClubOffers(
  market: Market,
): Promise<AdminPromoCodeDto[]> {
  const rows = await prisma.promoCode.findMany({
    where: { clubVisible: true, OR: [{ market }, { market: null }] },
    include: promoInclude(),
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }, { code: "asc" }],
  });

  return rows.map(toPromoCodeDto);
}

export async function createSuperAdminClubOffer(input: {
  authorization: AuthorizationContext;
  market: Market;
  input: SuperAdminCreatePromoCodeInput;
  requestId?: string;
}): Promise<AdminPromoCodeDto> {
  const market = input.market;
  const outletId = await requireOutlet(input.input.outletId, market);
  await requireBrand(input.input.brandId);
  await ensureUniquePromoCode(input.input.code);

  const row = await prisma.$transaction(async (tx) => {
    const offer = await tx.promoCode.create({
      data: {
        code: input.input.code,
        type: input.input.type,
        name: input.input.name,
        description: input.input.description ?? null,
        organizationName: input.input.organizationName ?? null,
        discountType: input.input.discountType,
        amountMinor:
          input.input.discountType === "fixed_amount"
            ? (input.input.amountMinor ?? null)
            : null,
        percentageBasisPoints:
          input.input.discountType === "percentage"
            ? (input.input.percentageBasisPoints ?? null)
            : null,
        maxDiscountMinor:
          input.input.discountType === "percentage"
            ? (input.input.maxDiscountMinor ?? null)
            : null,
        minimumOrderMinor: input.input.minimumOrderMinor ?? null,
        usageLimit: input.input.usageLimit ?? null,
        perUserLimit: input.input.perUserLimit ?? null,
        market,
        outletId,
        brandId: input.input.brandId ?? null,
        validFrom: input.input.validFrom
          ? new Date(input.input.validFrom)
          : new Date(),
        validTo: input.input.validTo ? new Date(input.input.validTo) : null,
        isActive: input.input.isActive ?? true,
        // Club offers are always club-visible regardless of the request body.
        clubVisible: true,
        clubTag: input.input.clubTag ?? null,
        clubMinOrders: input.input.clubMinOrders ?? null,
        clubMaxOrders: input.input.clubMaxOrders ?? null,
      },
      include: promoInclude(),
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market,
      module: CLUB_AUDIT_MODULE,
      action: "CREATE_CLUB_OFFER",
      entityType: "PromoCode",
      entityId: offer.id,
      outletId,
      requestId: input.requestId,
      payload: compactPayload({ code: offer.code, type: offer.type }),
    });

    return offer;
  });

  return toPromoCodeDto(row);
}

export async function updateSuperAdminClubOffer(input: {
  authorization: AuthorizationContext;
  market: Market;
  id: string;
  input: AdminUpdatePromoCodeInput;
  requestId?: string;
}): Promise<AdminPromoCodeDto> {
  const existing = await requireClubOffer(input.market, input.id);
  const merged = mergePromoPatch(existing, input.input);
  validateMergedPromoCode(merged);
  await requireBrand(merged.brandId);

  if (input.input.code && input.input.code !== existing.code) {
    await ensureUniquePromoCode(input.input.code, input.id);
  }

  const row = await prisma.$transaction(async (tx) => {
    const offer = await tx.promoCode.update({
      where: { id: input.id },
      data: {
        code: input.input.code ?? undefined,
        type: input.input.type ?? undefined,
        name: input.input.name ?? undefined,
        description:
          input.input.description === undefined
            ? undefined
            : input.input.description,
        organizationName:
          input.input.organizationName === undefined
            ? undefined
            : input.input.organizationName,
        discountType: input.input.discountType ?? undefined,
        amountMinor:
          merged.discountType === "fixed_amount" ? merged.amountMinor : null,
        percentageBasisPoints:
          merged.discountType === "percentage"
            ? merged.percentageBasisPoints
            : null,
        maxDiscountMinor:
          merged.discountType === "percentage" ? merged.maxDiscountMinor : null,
        minimumOrderMinor: merged.minimumOrderMinor,
        usageLimit: merged.usageLimit,
        perUserLimit: merged.perUserLimit,
        brandId: merged.brandId,
        validFrom: input.input.validFrom
          ? new Date(input.input.validFrom)
          : undefined,
        validTo:
          input.input.validTo === undefined
            ? undefined
            : input.input.validTo
              ? new Date(input.input.validTo)
              : null,
        isActive: input.input.isActive ?? undefined,
        // Stay club-visible; only club metadata can change here.
        clubTag: input.input.clubTag === undefined ? undefined : input.input.clubTag,
        clubMinOrders:
          input.input.clubMinOrders === undefined
            ? undefined
            : input.input.clubMinOrders,
        clubMaxOrders:
          input.input.clubMaxOrders === undefined
            ? undefined
            : input.input.clubMaxOrders,
      },
      include: promoInclude(),
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market: input.market,
      module: CLUB_AUDIT_MODULE,
      action: "UPDATE_CLUB_OFFER",
      entityType: "PromoCode",
      entityId: offer.id,
      outletId: offer.outletId,
      requestId: input.requestId,
      payload: compactPayload({ code: offer.code, patch: input.input }),
    });

    return offer;
  });

  return toPromoCodeDto(row);
}

export async function deactivateSuperAdminClubOffer(input: {
  authorization: AuthorizationContext;
  market: Market;
  id: string;
  requestId?: string;
}): Promise<AdminPromoCodeDto> {
  await requireClubOffer(input.market, input.id);

  const row = await prisma.$transaction(async (tx) => {
    const offer = await tx.promoCode.update({
      where: { id: input.id },
      data: { isActive: false },
      include: promoInclude(),
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market: input.market,
      module: CLUB_AUDIT_MODULE,
      action: "DEACTIVATE_CLUB_OFFER",
      entityType: "PromoCode",
      entityId: offer.id,
      outletId: offer.outletId,
      requestId: input.requestId,
      payload: compactPayload({ code: offer.code }),
    });

    return offer;
  });

  return toPromoCodeDto(row);
}
