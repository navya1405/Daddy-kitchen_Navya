import { prisma, type Market, type OrderStatus } from "@repo/db";
import type {
  SuperAdminAlertDto,
  SuperAdminDashboardAlertsDto,
  SuperAdminDashboardKpisDto,
  SuperAdminRevenueTrendDto,
  SuperAdminTopLocationsDto,
  SuperAdminTopLocationDto,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { formatZonedDateOnly, resolveZonedDateTime } from "@/lib/timezone.js";

// The Super Admin portal is COUNTRY-SCOPED: each market is a separate stack with
// its own database, so every query here filters `where: { market }` for the one
// market resolved from the request context. There is no cross-market view.

// Cancelled/refunded orders never contribute to revenue. Mirrors the admin
// reports/dashboard modules so every surface agrees on what "revenue" means.
const NON_REVENUE_STATUSES: OrderStatus[] = [
  "cancelled",
  "refunded",
];

const SHORT_MONTH = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// FR-133 alert categories with no real data source yet — surfaced so the UI can
// note them and Phase 2 can wire them up.
const UNAVAILABLE_ALERT_TYPES = [
  "preorder-capacity",
  "delivery-partner-applications",
  "daddys-club-milestones",
  "gift-card-inventory",
];

function marketTimezone(market: Market): string {
  return marketDefaults[market].timezone;
}

function currencyFor(market: Market): string {
  return marketDefaults[market].currency;
}

// "YYYY-MM" of the current calendar month in the market's timezone.
function currentMonthKey(market: Market): string {
  return formatZonedDateOnly(new Date(), marketTimezone(market)).slice(0, 7);
}

// Shift a "YYYY-MM" key by a whole number of months.
function shiftMonth(monthKey: string, delta: number): string {
  const [year = 0, month = 1] = monthKey.split("-").map(Number);
  const zeroBased = year * 12 + (month - 1) + delta;
  const newYear = Math.floor(zeroBased / 12);
  const newMonth = (zeroBased % 12) + 1;
  return `${newYear}-${String(newMonth).padStart(2, "0")}`;
}

// Half-open instant window [start, end) for a "YYYY-MM" calendar month in the
// market's timezone.
function monthWindow(
  market: Market,
  monthKey: string,
): { start: Date; end: Date } {
  const tz = marketTimezone(market);
  const start = resolveZonedDateTime(`${monthKey}-01`, "00:00", tz);
  const end = resolveZonedDateTime(`${shiftMonth(monthKey, 1)}-01`, "00:00", tz);
  return { start, end };
}

function round1(value: number | null): number | null {
  return value == null ? null : Math.round(value * 10) / 10;
}

async function revenueForMonth(
  market: Market,
  monthKey: string,
): Promise<{ amountMinor: number; orders: number }> {
  const { start, end } = monthWindow(market, monthKey);
  const aggregate = await prisma.order.aggregate({
    where: {
      market,
      placedAt: { gte: start, lt: end },
      status: { notIn: NON_REVENUE_STATUSES },
    },
    _sum: { totalMinor: true },
    _count: { _all: true },
  });

  return {
    amountMinor: aggregate._sum.totalMinor ?? 0,
    orders: aggregate._count._all,
  };
}

export async function getSuperAdminDashboardKpis(
  market: Market,
): Promise<SuperAdminDashboardKpisDto> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000);

  const [revenue, activeRestaurants, activeUsers, ratingAggregate] =
    await Promise.all([
      revenueForMonth(market, currentMonthKey(market)),
      prisma.outlet.count({
        where: { market, status: "active", isActive: true },
      }),
      prisma.order
        .findMany({
          where: {
            market,
            userId: { not: null },
            placedAt: { gte: thirtyDaysAgo },
            status: { notIn: NON_REVENUE_STATUSES },
          },
          select: { userId: true },
          distinct: ["userId"],
        })
        .then((rows) => rows.length),
      prisma.customerFeedback.aggregate({
        where: { outlet: { market }, status: { not: "hidden" } },
        _avg: { rating: true },
        _count: { _all: true },
      }),
    ]);

  return {
    currencyCode: currencyFor(market),
    revenueMinor: revenue.amountMinor,
    totalOrders: revenue.orders,
    activeRestaurants,
    activeUsers,
    averageRating: round1(ratingAggregate._avg.rating),
    reviewCount: ratingAggregate._count._all,
  };
}

export async function getSuperAdminDashboardTopLocations(
  market: Market,
): Promise<SuperAdminTopLocationsDto> {
  const monthKey = currentMonthKey(market);
  const { start, end } = monthWindow(market, monthKey);

  const [outlets, orderGroups, feedbackGroups] = await Promise.all([
    prisma.outlet.findMany({
      where: { market, status: "active" },
      select: { id: true, name: true, city: true, isActive: true },
    }),
    prisma.order.groupBy({
      by: ["outletId"],
      where: {
        market,
        placedAt: { gte: start, lt: end },
        status: { notIn: NON_REVENUE_STATUSES },
      },
      _sum: { totalMinor: true },
      _count: { _all: true },
    }),
    prisma.customerFeedback.groupBy({
      by: ["outletId"],
      where: { outlet: { market }, status: { not: "hidden" } },
      _avg: { rating: true },
    }),
  ]);

  const ordersByOutlet = new Map(
    orderGroups.map((row) => [
      row.outletId,
      { revenueMinor: row._sum.totalMinor ?? 0, orders: row._count._all },
    ]),
  );
  const ratingByOutlet = new Map(
    feedbackGroups.map((row) => [row.outletId, round1(row._avg.rating)]),
  );

  const currencyCode = currencyFor(market);
  const locations = outlets
    .map((outlet): SuperAdminTopLocationDto => {
      const stats = ordersByOutlet.get(outlet.id);
      return {
        outletId: outlet.id,
        name: outlet.name,
        location: outlet.city,
        currencyCode,
        orders: stats?.orders ?? 0,
        revenueMinor: stats?.revenueMinor ?? 0,
        rating: ratingByOutlet.get(outlet.id) ?? null,
        status: outlet.isActive ? "live" : "offline",
      };
    })
    .sort((a, b) => b.orders - a.orders || b.revenueMinor - a.revenueMinor);

  return { locations };
}

export async function getSuperAdminDashboardAlerts(
  market: Market,
): Promise<SuperAdminDashboardAlertsDto> {
  // Unresponded complaints (red) — the one alert category with a real source:
  // pending low-rated feedback (FR-133). Pre-order capacity, delivery-partner
  // applications, Daddy's Club milestones, and gift-card inventory are Phase-2
  // features with no data yet (see UNAVAILABLE_ALERT_TYPES).
  const complaints = await prisma.customerFeedback.findMany({
    where: {
      status: "pending",
      rating: { lte: 2 },
      outlet: { market },
    },
    select: {
      id: true,
      rating: true,
      reviewText: true,
      createdAt: true,
      outletId: true,
      outlet: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const alerts: SuperAdminAlertDto[] = complaints.map((complaint) => ({
    id: `complaint:${complaint.id}`,
    type: "unresponded-complaint",
    severity: "red",
    title: `Unresponded complaint · ${complaint.outlet.name}`,
    description:
      complaint.reviewText?.trim() ||
      `${complaint.rating}-star review awaiting a response.`,
    outletId: complaint.outletId,
    timestamp: complaint.createdAt.toISOString(),
  }));

  return { alerts, unavailableTypes: UNAVAILABLE_ALERT_TYPES };
}

export async function getSuperAdminDashboardRevenueTrend(
  market: Market,
): Promise<SuperAdminRevenueTrendDto> {
  const currentKey = currentMonthKey(market);
  // Oldest → newest, ending on the current month.
  const monthKeys = Array.from({ length: 6 }, (_, index) =>
    shiftMonth(currentKey, index - 5),
  );

  const points = await Promise.all(
    monthKeys.map(async (monthKey) => {
      const { amountMinor, orders } = await revenueForMonth(market, monthKey);
      const monthIndex = Number(monthKey.split("-")[1]) - 1;
      return {
        month: monthKey,
        label: SHORT_MONTH[monthIndex] ?? monthKey,
        amountMinor,
        orders,
        isCurrent: monthKey === currentKey,
      };
    }),
  );

  return { currencyCode: currencyFor(market), points };
}
