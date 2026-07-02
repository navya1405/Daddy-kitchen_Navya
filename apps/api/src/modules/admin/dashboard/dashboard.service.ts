import { prisma, type Market, type MembershipRole, type OrderStatus } from "@repo/db";
import type {
  AdminDashboardKitchenActivityDto,
  AdminDashboardKitchenActivityRowDto,
  AdminDashboardSummaryDto,
  DashboardTrendDirection,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { formatZonedDateOnly, resolveZonedDateTime } from "@/lib/timezone.js";

// In-progress orders that still demand operator attention. Anything else is a
// terminal state (delivered/collected/completed) or a closed one
// (cancelled/refunded) and is not "live".
const LIVE_ORDER_STATUSES: OrderStatus[] = [
  "placed",
  "confirmed",
  "amended",
  "preparing",
  "ready",
  "dispatched",
];

// Orders in these states never count toward revenue.
const NON_REVENUE_STATUSES: OrderStatus[] = [
  "cancelled",
  "refunded",
];

// Operational outlet staff. Mirrors the role set used by the admin/staff module.
const STAFF_ROLES: MembershipRole[] = [
  "kitchen_staff",
  "counter_staff",
  "delivery_staff",
];

type OutletDayWindow = {
  outletId: string;
  startToday: Date;
  startYesterday: Date;
};

async function resolveOutletDayWindow(
  authorization: AuthorizationContext,
): Promise<OutletDayWindow> {
  const outletId = resolveAdminOutletId(authorization);
  const outlet = await prisma.outlet.findUnique({
    where: { id: outletId },
    select: { timezone: true },
  });

  const timezone = outlet?.timezone ?? null;
  const now = new Date();
  const todayStr = formatZonedDateOnly(now, timezone);
  const startToday = resolveZonedDateTime(todayStr, "00:00", timezone);

  // Resolve "yesterday" through the same zoned helper so DST transitions never
  // shift the boundary onto the wrong wall-clock day.
  const yesterdayStr = new Date(Date.parse(`${todayStr}T00:00:00.000Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);
  const startYesterday = resolveZonedDateTime(yesterdayStr, "00:00", timezone);

  return { outletId, startToday, startYesterday };
}

function computeTrend(
  today: number,
  yesterday: number,
): { direction: DashboardTrendDirection; percent: number | null } {
  if (yesterday === 0) {
    return { direction: today > 0 ? "up" : "flat", percent: null };
  }

  const change = ((today - yesterday) / yesterday) * 100;
  const percent = Math.round(change * 10) / 10;
  const direction: DashboardTrendDirection =
    percent > 0 ? "up" : percent < 0 ? "down" : "flat";

  return { direction, percent };
}

export async function getAdminDashboardSummary(
  authorization: AuthorizationContext,
  market: Market,
): Promise<AdminDashboardSummaryDto> {
  const { outletId, startToday, startYesterday } =
    await resolveOutletDayWindow(authorization);

  const [
    liveOrders,
    ordersToday,
    ordersYesterday,
    revenueToday,
    itemsRevenueToday,
    staffActive,
    staffTotal,
    feedbackPending,
  ] = await Promise.all([
    prisma.order.count({
      where: { outletId, status: { in: LIVE_ORDER_STATUSES } },
    }),
    prisma.order.count({
      where: { outletId, placedAt: { gte: startToday } },
    }),
    prisma.order.count({
      where: {
        outletId,
        placedAt: { gte: startYesterday, lt: startToday },
      },
    }),
    prisma.order.aggregate({
      where: {
        outletId,
        placedAt: { gte: startToday },
        status: { notIn: NON_REVENUE_STATUSES },
      },
      _sum: { totalMinor: true },
    }),
    // Item-line portion of today's revenue, so the card can split items vs charges.
    prisma.orderItem.aggregate({
      where: {
        order: {
          outletId,
          placedAt: { gte: startToday },
          status: { notIn: NON_REVENUE_STATUSES },
        },
      },
      _sum: { lineTotalMinor: true },
    }),
    prisma.userMembership.count({
      where: { outletId, role: { in: STAFF_ROLES }, isActive: true },
    }),
    prisma.userMembership.count({
      where: { outletId, role: { in: STAFF_ROLES } },
    }),
    prisma.customerFeedback.count({
      where: { outletId, status: "pending" },
    }),
  ]);

  const todaysRevenueMinor = revenueToday._sum.totalMinor ?? 0;
  const todaysItemsRevenueMinor = itemsRevenueToday._sum.lineTotalMinor ?? 0;

  return {
    liveOrders: {
      count: liveOrders,
      trend: computeTrend(ordersToday, ordersYesterday),
    },
    todaysRevenueMinor,
    todaysItemsRevenueMinor,
    todaysAdditionalChargesMinor: todaysRevenueMinor - todaysItemsRevenueMinor,
    activeStaff: { current: staffActive, total: staffTotal },
    feedbackPending,
    currencyCode: marketDefaults[market].currency,
  };
}

type KitchenActivityAccumulator = {
  orderIds: Set<string>;
  revenueMinor: number;
  prepTotalMs: number;
  prepCount: number;
};

export async function getAdminDashboardKitchenActivity(
  authorization: AuthorizationContext,
  market: Market,
): Promise<AdminDashboardKitchenActivityDto> {
  const { outletId, startToday } = await resolveOutletDayWindow(authorization);

  const [kitchens, orders, staffCount] = await Promise.all([
    prisma.kitchen.findMany({
      where: { outletId },
      include: { brand: { select: { name: true } } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.order.findMany({
      where: {
        outletId,
        placedAt: { gte: startToday },
        status: { notIn: NON_REVENUE_STATUSES },
      },
      select: {
        id: true,
        confirmedAt: true,
        readyAt: true,
        items: { select: { kitchenId: true, lineTotalMinor: true } },
      },
    }),
    // No kitchen<->staff assignment model exists yet, so the per-row staff count
    // reflects the outlet's active kitchen staff (shared across kitchens).
    prisma.userMembership.count({
      where: { outletId, role: "kitchen_staff", isActive: true },
    }),
  ]);

  const byKitchen = new Map<string, KitchenActivityAccumulator>();
  for (const order of orders) {
    const prepMs =
      order.confirmedAt && order.readyAt
        ? order.readyAt.getTime() - order.confirmedAt.getTime()
        : null;

    for (const item of order.items) {
      if (!item.kitchenId) continue;

      let acc = byKitchen.get(item.kitchenId);
      if (!acc) {
        acc = { orderIds: new Set(), revenueMinor: 0, prepTotalMs: 0, prepCount: 0 };
        byKitchen.set(item.kitchenId, acc);
      }

      acc.revenueMinor += item.lineTotalMinor;
      if (!acc.orderIds.has(order.id)) {
        acc.orderIds.add(order.id);
        if (prepMs != null && prepMs >= 0) {
          acc.prepTotalMs += prepMs;
          acc.prepCount += 1;
        }
      }
    }
  }

  const rows: AdminDashboardKitchenActivityRowDto[] = kitchens.map((kitchen) => {
    const acc = byKitchen.get(kitchen.id);
    const avgPrepTimeMinutes =
      acc && acc.prepCount > 0
        ? Math.round(acc.prepTotalMs / acc.prepCount / 60_000)
        : null;

    return {
      kitchenId: kitchen.id,
      brandId: kitchen.brandId,
      kitchenName: kitchen.name,
      brandName: kitchen.brand.name,
      status: kitchen.status,
      orders: acc?.orderIds.size ?? 0,
      revenueMinor: acc?.revenueMinor ?? 0,
      avgPrepTimeMinutes,
      staffCount,
    };
  });

  return { currencyCode: marketDefaults[market].currency, kitchens: rows };
}
