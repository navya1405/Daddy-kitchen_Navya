import { prisma, type Market, type OrderStatus } from "@repo/db";
import type { ClubOfferListDto } from "@repo/shared";
import { CONFIRMED_ORDER_STATUSES } from "@repo/shared";

import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

const confirmedOrderStatuses = [...CONFIRMED_ORDER_STATUSES] as OrderStatus[];

/**
 * Counts the orders that make up a customer's Daddy's Club audience bucket —
 * orders that have reached at least `confirmed` in this market.
 */
async function countConfirmedOrders(
  userId: string,
  market: Market,
): Promise<number> {
  return prisma.order.count({
    where: {
      userId,
      market,
      status: { in: confirmedOrderStatuses },
    },
  });
}

/**
 * Lists the Daddy's Club offers a customer is eligible to copy from `/club`.
 * Audience targeting is hard: an offer is only returned when the customer's
 * confirmed-order count falls inside its `clubMinOrders`/`clubMaxOrders`
 * window. Guests are treated as zero confirmed orders, so they only ever see
 * offers open to newcomers (`clubMinOrders` null or 0).
 */
export async function listClubOffers(
  market: Market,
  authorization: AuthorizationContext | null,
): Promise<ClubOfferListDto> {
  const now = new Date();
  const orderCount = authorization
    ? await countConfirmedOrders(authorization.user.id, market)
    : 0;

  const rows = await prisma.promoCode.findMany({
    where: {
      deletedAt: null,
      clubVisible: true,
      isActive: true,
      validFrom: { lte: now },
      AND: [
        { OR: [{ market: null }, { market }] },
        { OR: [{ validTo: null }, { validTo: { gt: now } }] },
        { OR: [{ clubMinOrders: null }, { clubMinOrders: { lte: orderCount } }] },
        { OR: [{ clubMaxOrders: null }, { clubMaxOrders: { gte: orderCount } }] },
      ],
    },
    orderBy: { validFrom: "desc" },
  });

  return {
    offers: rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      clubTag: row.clubTag,
      discountType: row.discountType,
      amountMinor: row.amountMinor,
      percentageBasisPoints: row.percentageBasisPoints,
      maxDiscountMinor: row.maxDiscountMinor,
      minimumOrderMinor: row.minimumOrderMinor,
      validTo: row.validTo ? row.validTo.toISOString() : null,
    })),
  };
}
