import { randomBytes } from "node:crypto";

import { Prisma, prisma, type Market } from "@repo/db";
import type {
  AdminGiftCardDetailDto,
  AdminGiftCardDto,
  AdminPromoCodeDto,
  AdminPromoCodeStatsDto,
  AdminUpdatePromoCodeInput,
  SuperAdminGiftCardDenominationConfigDto,
  SuperAdminGiftCardReportDto,
  SuperAdminGiftCardsQuery,
  SuperAdminCreatePromoCodeInput,
  SuperAdminIssueComplimentaryGiftCardInput,
  SuperAdminPromoCodeDetailDto,
  SuperAdminPromoReportDto,
  SuperAdminPromotionsOverviewDto,
  SuperAdminUpdateGiftCardDenominationConfigInput,
} from "@repo/shared";
import { marketDefaults, validatePromoCodeWrite } from "@repo/shared";
import { z } from "zod";

import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { notifyGiftCardIssued } from "@/modules/notifications/notification-events.js";
import { resolveGiftCardRecipient } from "@/modules/gift-cards/gift-cards.service.js";

export type PromoCodeRow = Prisma.PromoCodeGetPayload<{
  include: ReturnType<typeof promoInclude>;
}>;

type GiftCardRow = Prisma.GiftCardGetPayload<{
  include: { issuedAtOutlet: { select: { name: true } } };
}>;

type GiftCardDetailRow = Prisma.GiftCardGetPayload<{
  include: ReturnType<typeof giftCardDetailInclude>;
}>;

type AuditClient = Pick<Prisma.TransactionClient, "auditLog">;
type GiftCardCodeClient = Pick<Prisma.TransactionClient, "giftCard">;

export function compactPayload(
  value: Record<string, unknown>,
): Prisma.InputJsonObject {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as Prisma.InputJsonObject;
}

export async function writeAuditLog(input: {
  client: AuditClient;
  authorization: AuthorizationContext;
  market: Market;
  action: string;
  entityType: string;
  entityId: string;
  outletId: string | null;
  requestId?: string;
  payload?: Prisma.InputJsonObject;
  module?: string;
}) {
  await input.client.auditLog.create({
    data: {
      actorUserId: input.authorization.user.id,
      actorType: "user",
      outletId: input.outletId,
      market: input.market,
      module: input.module ?? "superadmin-promotions",
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      requestId: input.requestId ?? null,
      payload: input.payload,
    },
  });
}

export function promoInclude() {
  return {
    outlet: { select: { name: true } },
    brand: { select: { name: true } },
    usages: {
      select: {
        discountMinor: true,
        order: { select: { market: true, totalMinor: true } },
      },
    },
  } satisfies Prisma.PromoCodeInclude;
}

function giftCardDetailInclude() {
  return {
    issuedAtOutlet: { select: { name: true } },
    ledgerEntries: {
      orderBy: { createdAt: "desc" },
      include: { order: { select: { publicId: true } } },
    },
  } satisfies Prisma.GiftCardInclude;
}

function promoStats(row: PromoCodeRow): AdminPromoCodeStatsDto {
  return row.usages.reduce(
    (stats, usage) => ({
      redemptionCount: stats.redemptionCount + 1,
      totalDiscountMinor: stats.totalDiscountMinor + usage.discountMinor,
      revenueMinor: stats.revenueMinor + usage.order.totalMinor,
    }),
    { redemptionCount: 0, totalDiscountMinor: 0, revenueMinor: 0 },
  );
}

export function toPromoCodeDto(row: PromoCodeRow): AdminPromoCodeDto {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    name: row.name,
    description: row.description,
    organizationName: row.organizationName,
    discountType: row.discountType,
    amountMinor: row.amountMinor,
    percentageBasisPoints: row.percentageBasisPoints,
    maxDiscountMinor: row.maxDiscountMinor,
    minimumOrderMinor: row.minimumOrderMinor,
    usageLimit: row.usageLimit,
    perUserLimit: row.perUserLimit,
    market: row.market,
    outletId: row.outletId,
    outletName: row.outlet?.name ?? null,
    brandId: row.brandId,
    brandName: row.brand?.name ?? null,
    validFrom: row.validFrom.toISOString(),
    validTo: row.validTo ? row.validTo.toISOString() : null,
    isActive: row.isActive,
    clubVisible: row.clubVisible,
    clubTag: row.clubTag,
    clubMinOrders: row.clubMinOrders,
    clubMaxOrders: row.clubMaxOrders,
    stats: promoStats(row),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toPromoCodeDetailDto(row: PromoCodeRow): SuperAdminPromoCodeDetailDto {
  return toPromoCodeDto(row);
}

function toGiftCardDto(row: GiftCardRow): AdminGiftCardDto {
  return {
    id: row.id,
    code: row.code,
    issuedAtOutletId: row.issuedAtOutletId,
    issuedAtOutletName: row.issuedAtOutlet?.name ?? null,
    recipientName: row.recipientName,
    recipientEmail: row.recipientEmail,
    initialBalanceMinor: row.initialBalanceMinor,
    currentBalanceMinor: row.currentBalanceMinor,
    currencyCode: row.currencyCode,
    market: row.market,
    status: row.status,
    purchasedAt: row.purchasedAt.toISOString(),
    activatedAt: row.activatedAt ? row.activatedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toGiftCardDetailDto(row: GiftCardDetailRow): AdminGiftCardDetailDto {
  return {
    ...toGiftCardDto(row),
    ledger: row.ledgerEntries.map((entry) => ({
      id: entry.id,
      entryType: entry.entryType,
      amountMinor: entry.amountMinor,
      balanceAfterMinor: entry.balanceAfterMinor,
      note: entry.note,
      orderId: entry.orderId,
      orderPublicId: entry.order?.publicId ?? null,
      paymentId: entry.paymentId,
      actorUserId: entry.actorUserId,
      createdAt: entry.createdAt.toISOString(),
    })),
  };
}

function toDenominationConfigDto(row: {
  id: string;
  market: Market;
  currencyCode: string;
  amountsMinor: number[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): SuperAdminGiftCardDenominationConfigDto {
  return {
    id: row.id,
    market: row.market,
    currencyCode: row.currencyCode,
    amountsMinor: row.amountsMinor,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function giftCardWhere(
  market: Market,
  query: SuperAdminGiftCardsQuery,
): Prisma.GiftCardWhereInput {
  const and: Prisma.GiftCardWhereInput[] = [{ market }];

  if (query.status) and.push({ status: query.status });

  if (query.search) {
    and.push({
      OR: [
        { code: { contains: query.search, mode: "insensitive" } },
        { recipientName: { contains: query.search, mode: "insensitive" } },
        { recipientEmail: { contains: query.search, mode: "insensitive" } },
      ],
    });
  }

  if (query.scope === "issued") {
    and.push({ issuedAtOutletId: { not: null } });
  } else if (query.scope === "redeemed") {
    and.push({ ledgerEntries: { some: { entryType: "redemption" } } });
  }

  return { AND: and };
}

export async function ensureUniquePromoCode(code: string, ignoreId?: string) {
  const clash = await prisma.$unfiltered.promoCode.findFirst({
    where: {
      code: { equals: code, mode: "insensitive" },
      ...(ignoreId ? { NOT: { id: ignoreId } } : {}),
    },
    select: { id: true },
  });

  if (clash) {
    throw new ValidationError("A promo code with this code already exists.", [
      { path: "code", message: "Code must be unique." },
    ]);
  }
}

export async function requireOutlet(
  outletId: string | null | undefined,
  market: Market,
) {
  if (!outletId) return null;

  const outlet = await prisma.outlet.findFirst({
    where: { id: outletId, market },
    select: { id: true },
  });

  if (!outlet) throw new NotFoundError("Outlet not found for this market.");
  return outlet.id;
}

export async function requireBrand(brandId: string | null | undefined) {
  if (!brandId) return;

  const brand = await prisma.brand.findFirst({
    where: { id: brandId },
    select: { id: true },
  });

  if (!brand) throw new NotFoundError("Brand not found.");
}

export function validateMergedPromoCode(input: ReturnType<typeof mergePromoPatch>) {
  const result = z
    .object({})
    .passthrough()
    .superRefine((value, context) => {
      validatePromoCodeWrite(value as never, context);
    })
    .safeParse(input);

  if (!result.success) {
    throw new ValidationError(
      "Promo code update is invalid.",
      result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    );
  }
}

export function mergePromoPatch(
  existing: PromoCodeRow,
  input: AdminUpdatePromoCodeInput,
) {
  return {
    code: input.code ?? existing.code,
    type: input.type ?? existing.type,
    name: input.name ?? existing.name,
    description:
      input.description === undefined
        ? existing.description
        : input.description,
    organizationName:
      input.organizationName === undefined
        ? existing.organizationName
        : input.organizationName,
    discountType: input.discountType ?? existing.discountType,
    amountMinor:
      input.amountMinor === undefined
        ? existing.amountMinor
        : input.amountMinor,
    percentageBasisPoints:
      input.percentageBasisPoints === undefined
        ? existing.percentageBasisPoints
        : input.percentageBasisPoints,
    maxDiscountMinor:
      input.maxDiscountMinor === undefined
        ? existing.maxDiscountMinor
        : input.maxDiscountMinor,
    minimumOrderMinor:
      input.minimumOrderMinor === undefined
        ? existing.minimumOrderMinor
        : input.minimumOrderMinor,
    usageLimit:
      input.usageLimit === undefined ? existing.usageLimit : input.usageLimit,
    perUserLimit:
      input.perUserLimit === undefined
        ? existing.perUserLimit
        : input.perUserLimit,
    brandId: input.brandId === undefined ? existing.brandId : input.brandId,
    validFrom: input.validFrom ?? existing.validFrom.toISOString(),
    validTo:
      input.validTo === undefined
        ? (existing.validTo?.toISOString() ?? null)
        : input.validTo,
    isActive: input.isActive ?? existing.isActive,
    clubVisible: input.clubVisible ?? existing.clubVisible,
    clubTag: input.clubTag === undefined ? existing.clubTag : input.clubTag,
    clubMinOrders:
      input.clubMinOrders === undefined
        ? existing.clubMinOrders
        : input.clubMinOrders,
    clubMaxOrders:
      input.clubMaxOrders === undefined
        ? existing.clubMaxOrders
        : input.clubMaxOrders,
  };
}

async function requirePromoCode(
  market: Market,
  id: string,
): Promise<PromoCodeRow> {
  const row = await prisma.promoCode.findFirst({
    where: { id, OR: [{ market }, { market: null }] },
    include: promoInclude(),
  });

  if (!row) throw new NotFoundError("Promo code not found.");
  return row;
}

async function generateUniqueGiftCardCode(
  client: GiftCardCodeClient,
  market: Market,
): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = `GC-${market}-${randomBytes(5).toString("hex").toUpperCase()}`;
    const existing = await client.giftCard.findFirst({
      where: { code },
      select: { id: true },
    });

    if (!existing) return code;
  }

  throw new ValidationError("Could not generate a unique gift card code.");
}

async function listPromoCodes(market: Market): Promise<AdminPromoCodeDto[]> {
  const rows = await prisma.promoCode.findMany({
    where: { OR: [{ market }, { market: null }] },
    include: promoInclude(),
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }, { code: "asc" }],
  });

  return rows.map(toPromoCodeDto);
}

export async function getSuperAdminPromotionsOverview(
  market: Market,
): Promise<SuperAdminPromotionsOverviewDto> {
  const [
    promoCodes,
    giftCards,
    promoReport,
    giftCardReport,
    denominationConfigs,
  ] = await Promise.all([
    listPromoCodes(market),
    listSuperAdminGiftCards(market, {}),
    getSuperAdminPromoReports(market),
    getSuperAdminGiftCardReports(market),
    listSuperAdminGiftCardDenominationConfigs(market),
  ]);

  return {
    promoCodes,
    giftCards,
    promoReport,
    giftCardReport,
    denominationConfig: denominationConfigs[0] ?? null,
  };
}

export async function listSuperAdminPromoCodes(
  market: Market,
): Promise<AdminPromoCodeDto[]> {
  return listPromoCodes(market);
}

export async function getSuperAdminPromoCodeDetail(
  market: Market,
  id: string,
): Promise<SuperAdminPromoCodeDetailDto> {
  return toPromoCodeDetailDto(await requirePromoCode(market, id));
}

export async function createSuperAdminPromoCode(input: {
  authorization: AuthorizationContext;
  requestMarket: Market;
  input: SuperAdminCreatePromoCodeInput;
  requestId?: string;
}): Promise<AdminPromoCodeDto> {
  const market = input.requestMarket;
  const outletId = await requireOutlet(input.input.outletId, market);
  await requireBrand(input.input.brandId);
  await ensureUniquePromoCode(input.input.code);

  const row = await prisma.$transaction(async (tx) => {
    const promoCode = await tx.promoCode.create({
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
      },
      include: promoInclude(),
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market,
      action: "CREATE_PROMO_CODE",
      entityType: "PromoCode",
      entityId: promoCode.id,
      outletId,
      requestId: input.requestId,
      payload: compactPayload({ code: promoCode.code, type: promoCode.type }),
    });

    return promoCode;
  });

  return toPromoCodeDto(row);
}

export async function updateSuperAdminPromoCode(input: {
  authorization: AuthorizationContext;
  market: Market;
  id: string;
  input: AdminUpdatePromoCodeInput;
  requestId?: string;
}): Promise<AdminPromoCodeDto> {
  const existing = await requirePromoCode(input.market, input.id);
  const merged = mergePromoPatch(existing, input.input);
  validateMergedPromoCode(merged);
  await requireBrand(merged.brandId);

  if (input.input.code && input.input.code !== existing.code) {
    await ensureUniquePromoCode(input.input.code, input.id);
  }

  const row = await prisma.$transaction(async (tx) => {
    const promoCode = await tx.promoCode.update({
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
      },
      include: promoInclude(),
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market: input.market,
      action: "UPDATE_PROMO_CODE",
      entityType: "PromoCode",
      entityId: promoCode.id,
      outletId: promoCode.outletId,
      requestId: input.requestId,
      payload: compactPayload({ code: promoCode.code, patch: input.input }),
    });

    return promoCode;
  });

  return toPromoCodeDto(row);
}

export async function deactivateSuperAdminPromoCode(input: {
  authorization: AuthorizationContext;
  market: Market;
  id: string;
  requestId?: string;
}): Promise<AdminPromoCodeDto> {
  const existing = await requirePromoCode(input.market, input.id);

  const row = await prisma.$transaction(async (tx) => {
    const promoCode = await tx.promoCode.update({
      where: { id: input.id },
      data: { isActive: false },
      include: promoInclude(),
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market: input.market,
      action: "DEACTIVATE_PROMO_CODE",
      entityType: "PromoCode",
      entityId: promoCode.id,
      outletId: promoCode.outletId,
      requestId: input.requestId,
      payload: compactPayload({ code: promoCode.code }),
    });

    return promoCode;
  });

  return toPromoCodeDto(row);
}

export async function listSuperAdminGiftCards(
  market: Market,
  query: SuperAdminGiftCardsQuery,
): Promise<AdminGiftCardDto[]> {
  const rows = await prisma.giftCard.findMany({
    where: giftCardWhere(market, query),
    include: { issuedAtOutlet: { select: { name: true } } },
    orderBy: [{ createdAt: "desc" }, { code: "asc" }],
  });

  return rows.map(toGiftCardDto);
}

export async function getSuperAdminGiftCardDetail(
  market: Market,
  id: string,
): Promise<AdminGiftCardDetailDto> {
  const row = await prisma.giftCard.findFirst({
    where: { id, market },
    include: giftCardDetailInclude(),
  });

  if (!row) throw new NotFoundError("Gift card not found.");
  return toGiftCardDetailDto(row);
}

export async function getSuperAdminPromoReports(
  market: Market,
): Promise<SuperAdminPromoReportDto> {
  const [promoCodeCount, activePromoCodeCount, usages] = await Promise.all([
    prisma.promoCode.count({ where: { OR: [{ market }, { market: null }] } }),
    prisma.promoCode.count({
      where: { isActive: true, OR: [{ market }, { market: null }] },
    }),
    prisma.promoUsage.findMany({
      where: { order: { market } },
      select: { discountMinor: true, order: { select: { totalMinor: true } } },
    }),
  ]);

  return usages.reduce(
    (stats, usage) => ({
      ...stats,
      redemptionCount: stats.redemptionCount + 1,
      totalDiscountMinor: stats.totalDiscountMinor + usage.discountMinor,
      revenueMinor: stats.revenueMinor + usage.order.totalMinor,
    }),
    {
      market,
      promoCodeCount,
      activePromoCodeCount,
      redemptionCount: 0,
      totalDiscountMinor: 0,
      revenueMinor: 0,
    },
  );
}

export async function getSuperAdminGiftCardReports(
  market: Market,
): Promise<SuperAdminGiftCardReportDto> {
  const [giftCards, redeemed] = await Promise.all([
    prisma.giftCard.findMany({
      where: { market },
      select: {
        status: true,
        initialBalanceMinor: true,
        currentBalanceMinor: true,
      },
    }),
    prisma.giftCardLedger.aggregate({
      where: { entryType: "redemption", giftCard: { market } },
      _sum: { amountMinor: true },
    }),
  ]);

  return giftCards.reduce(
    (stats, giftCard) => ({
      ...stats,
      giftCardCount: stats.giftCardCount + 1,
      activeGiftCardCount:
        stats.activeGiftCardCount + (giftCard.status === "active" ? 1 : 0),
      issuedMinor: stats.issuedMinor + giftCard.initialBalanceMinor,
      outstandingBalanceMinor:
        stats.outstandingBalanceMinor + giftCard.currentBalanceMinor,
    }),
    {
      market,
      giftCardCount: 0,
      activeGiftCardCount: 0,
      issuedMinor: 0,
      outstandingBalanceMinor: 0,
      redeemedMinor: Math.abs(redeemed._sum.amountMinor ?? 0),
    },
  );
}

export async function listSuperAdminGiftCardDenominationConfigs(
  market: Market,
): Promise<SuperAdminGiftCardDenominationConfigDto[]> {
  const rows = await prisma.giftCardDenominationConfig.findMany({
    where: { market },
    orderBy: { market: "asc" },
  });

  return rows.map(toDenominationConfigDto);
}

export async function updateSuperAdminGiftCardDenominationConfig(input: {
  authorization: AuthorizationContext;
  market: Market;
  input: SuperAdminUpdateGiftCardDenominationConfigInput;
  requestId?: string;
}): Promise<SuperAdminGiftCardDenominationConfigDto> {
  if (input.input.currencyCode !== marketDefaults[input.market].currency) {
    throw new ValidationError("Gift card currency does not match the market.", [
      { path: "currencyCode", message: "Use the market currency." },
    ]);
  }

  const sortedAmounts = [...new Set(input.input.amountsMinor)].sort(
    (a, b) => a - b,
  );

  const row = await prisma.$transaction(async (tx) => {
    const config = await tx.giftCardDenominationConfig.upsert({
      where: { market: input.market },
      update: {
        currencyCode: input.input.currencyCode,
        amountsMinor: sortedAmounts,
        isActive: input.input.isActive ?? undefined,
      },
      create: {
        market: input.market,
        currencyCode: input.input.currencyCode,
        amountsMinor: sortedAmounts,
        isActive: input.input.isActive ?? true,
      },
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market: input.market,
      action: "UPDATE_GIFT_CARD_DENOMINATIONS",
      entityType: "GiftCardDenominationConfig",
      entityId: config.id,
      outletId: null,
      requestId: input.requestId,
      payload: compactPayload({
        currencyCode: config.currencyCode,
        amountsMinor: config.amountsMinor,
        isActive: config.isActive,
      }),
    });

    return config;
  });

  return toDenominationConfigDto(row);
}

export async function issueSuperAdminComplimentaryGiftCard(input: {
  authorization: AuthorizationContext;
  market: Market;
  input: SuperAdminIssueComplimentaryGiftCardInput;
  requestId?: string;
}): Promise<AdminGiftCardDetailDto> {
  const outletId = await requireOutlet(input.input.outletId, input.market);

  if (input.input.currencyCode !== marketDefaults[input.market].currency) {
    throw new ValidationError("Gift card currency does not match the market.", [
      { path: "currencyCode", message: "Use the market currency." },
    ]);
  }

  const giftCardId = await prisma.$transaction(async (tx) => {
    const now = new Date();
    const recipient = await resolveGiftCardRecipient(
      tx,
      input.input.recipientEmail,
    );
    const code = await generateUniqueGiftCardCode(tx, input.market);
    const giftCard = await tx.giftCard.create({
      data: {
        code,
        purchaserUserId: null,
        recipientUserId: recipient.id,
        issuedAtOutletId: outletId,
        recipientName: input.input.recipientName ?? recipient.name,
        recipientEmail: recipient.email,
        initialBalanceMinor: input.input.amountMinor,
        currentBalanceMinor: input.input.amountMinor,
        currencyCode: input.input.currencyCode,
        market: input.market,
        status: "active",
        expiresAt: null,
        purchasedAt: now,
        activatedAt: now,
      },
      select: { id: true, code: true },
    });

    await tx.giftCardLedger.create({
      data: {
        giftCardId: giftCard.id,
        actorUserId: input.authorization.user.id,
        entryType: "complimentary",
        amountMinor: input.input.amountMinor,
        balanceAfterMinor: input.input.amountMinor,
        note:
          input.input.note ?? "Complimentary gift card issued by super admin.",
        metadata: { code: giftCard.code, outletId },
      },
    });

    await writeAuditLog({
      client: tx,
      authorization: input.authorization,
      market: input.market,
      action: "ISSUE_COMPLIMENTARY_GIFT_CARD",
      entityType: "GiftCard",
      entityId: giftCard.id,
      outletId,
      requestId: input.requestId,
      payload: compactPayload({
        code: giftCard.code,
        amountMinor: input.input.amountMinor,
        currencyCode: input.input.currencyCode,
      }),
    });

    return giftCard.id;
  });

  const detail = await getSuperAdminGiftCardDetail(input.market, giftCardId);

  void notifyGiftCardIssued({ market: input.market, giftCardId });

  return detail;
}
