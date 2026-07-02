import { prisma, type Market, type OrderStatus } from "@repo/db";
import type {
  SuperAdminAnalyticsBrandPerformanceDto,
  SuperAdminAnalyticsKpisDto,
  SuperAdminAnalyticsOrdersByKitchenDto,
  SuperAdminAnalyticsQuery,
  SuperAdminAnalyticsRange,
  SuperAdminAnalyticsResolvedRangeDto,
  SuperAdminAnalyticsRevenueByRestaurantDto,
  SuperAdminAnalyticsStoreCardsDto,
  SuperAdminAnalyticsStoreDetailDto,
  SuperAdminAnalyticsStoreStatus,
  SuperAdminAnalyticsTopItemDto,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import { formatZonedDateOnly, resolveZonedDateTime } from "@/lib/timezone.js";

// The Super Admin portal is COUNTRY-SCOPED: each market is a separate stack with
// its own database, so every query here filters `where: { market }` for the one
// market resolved from the request context. There is no cross-market view — the
// market *is* the report scope. Platform Analytics (SA-04) and Store-wise
// Analysis (SA-05) share this one aggregation layer (FR-144–159).

// Cancelled/refunded orders never contribute to revenue. Mirrors the dashboard
// and admin reports modules so every surface agrees on what "revenue" means.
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

// Exported so the Sales Report module (Phase 4) computes revenue, brand
// rollups, NPS, and CSV cells identically — both surfaces share this engine.
export function currencyFor(market: Market): string {
  return marketDefaults[market].currency;
}

function marketTimezone(market: Market): string {
  return marketDefaults[market].timezone;
}

export function round1(value: number | null): number | null {
  return value == null ? null : Math.round(value * 10) / 10;
}

function addCalendarDays(dateStr: string, days: number): string {
  return new Date(Date.parse(`${dateStr}T00:00:00.000Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

type AnalyticsWindow = {
  // Half-open instant window [start, end) in UTC, derived from the market zone.
  start: Date;
  end: Date;
  // The immediately preceding window of equal length, for delta comparisons.
  prevStart: Date;
  prevEnd: Date;
  // Inclusive calendar-day bounds echoed back to the UI for labelling.
  fromDate: string;
  toDate: string;
  range: SuperAdminAnalyticsRange;
};

// Resolve a 7d / 30d / 3m / custom preset to a concrete calendar-day window in
// the market timezone (FR-144). Presets end on "today" inclusive.
function resolveAnalyticsWindow(
  market: Market,
  query: SuperAdminAnalyticsQuery,
): AnalyticsWindow {
  const tz = marketTimezone(market);
  const todayStr = formatZonedDateOnly(new Date(), tz);

  let fromDate: string;
  let toDate: string;
  switch (query.range) {
    case "7d":
      fromDate = addCalendarDays(todayStr, -6);
      toDate = todayStr;
      break;
    case "30d":
      fromDate = addCalendarDays(todayStr, -29);
      toDate = todayStr;
      break;
    case "3m":
      fromDate = addCalendarDays(todayStr, -89);
      toDate = todayStr;
      break;
    case "custom":
      // Validation guarantees both bounds are present for a custom range.
      fromDate = query.from ?? todayStr;
      toDate = query.to ?? todayStr;
      break;
  }

  const start = resolveZonedDateTime(fromDate, "00:00", tz);
  // End is exclusive: the start of the day *after* the last included day.
  const end = resolveZonedDateTime(addCalendarDays(toDate, 1), "00:00", tz);

  // Prior window of equal length, ending exactly where this one starts.
  const lengthMs = end.getTime() - start.getTime();
  const prevEnd = start;
  const prevStart = new Date(start.getTime() - lengthMs);

  return { start, end, prevStart, prevEnd, fromDate, toDate, range: query.range };
}

function resolvedRangeDto(
  window: AnalyticsWindow,
): SuperAdminAnalyticsResolvedRangeDto {
  return { range: window.range, from: window.fromDate, to: window.toDate };
}

// 5-star feedback ratings mapped to NPS: 5 = promoter, 4 = passive, ≤3 =
// detractor. NPS = (promoters − detractors) / responses × 100, rounded. Null
// when there are no responses.
export function npsFromCounts(
  promoters: number,
  detractors: number,
  total: number,
) {
  if (total === 0) return null;
  return Math.round(((promoters - detractors) / total) * 100);
}

export type OrderRow = {
  id: string;
  userId: string | null;
  outletId: string;
  totalMinor: number;
  fulfillmentType: "delivery" | "pickup" | "walk_in";
  hasPreOrder: boolean;
  items: {
    menuItemId: string | null;
    brandId: string;
    brandName: string;
    itemName: string;
    quantity: number;
    lineTotalMinor: number;
  }[];
};

// Single revenue-bearing order load for a window, optionally scoped to one
// outlet. Every aggregate below is computed in memory from these rows so the
// platform and store surfaces compute identically (FR reuse note).
export async function loadOrders(
  market: Market,
  window: { start: Date; end: Date },
  outletId?: string,
): Promise<OrderRow[]> {
  const rows = await prisma.order.findMany({
    where: {
      market,
      ...(outletId ? { outletId } : {}),
      placedAt: { gte: window.start, lt: window.end },
      status: { notIn: NON_REVENUE_STATUSES },
    },
    select: {
      id: true,
      userId: true,
      outletId: true,
      totalMinor: true,
      fulfillmentType: true,
      preOrder: { select: { id: true } },
      items: {
        select: {
          menuItemId: true,
          brandId: true,
          brandName: true,
          itemName: true,
          quantity: true,
          lineTotalMinor: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    outletId: row.outletId,
    totalMinor: row.totalMinor,
    fulfillmentType: row.fulfillmentType,
    hasPreOrder: row.preOrder != null,
    items: row.items,
  }));
}

export function percentOf(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : 0;
}

/* ----------------------------------------------------- Platform Analytics */

export async function getSuperAdminAnalyticsKpis(
  market: Market,
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsKpisDto> {
  const window = resolveAnalyticsWindow(market, query);

  const [orders, ratingGroups] = await Promise.all([
    loadOrders(market, window),
    prisma.customerFeedback.groupBy({
      by: ["rating"],
      where: {
        outlet: { market },
        status: { not: "hidden" },
        createdAt: { gte: window.start, lt: window.end },
      },
      _count: { _all: true },
    }),
  ]);

  let revenueMinor = 0;
  let itemsRevenueMinor = 0;
  const customers = new Set<string>();
  for (const order of orders) {
    revenueMinor += order.totalMinor;
    for (const item of order.items) itemsRevenueMinor += item.lineTotalMinor;
    if (order.userId) customers.add(order.userId);
  }

  let promoters = 0;
  let detractors = 0;
  let reviewCount = 0;
  let ratingSum = 0;
  for (const group of ratingGroups) {
    const count = group._count._all;
    reviewCount += count;
    ratingSum += group.rating * count;
    if (group.rating >= 5) promoters += count;
    else if (group.rating <= 3) detractors += count;
  }

  return {
    currencyCode: currencyFor(market),
    resolvedRange: resolvedRangeDto(window),
    revenueMinor,
    itemsRevenueMinor,
    additionalChargesMinor: revenueMinor - itemsRevenueMinor,
    totalOrders: orders.length,
    activeCustomers: customers.size,
    nps: npsFromCounts(promoters, detractors, reviewCount),
    npsResponses: reviewCount,
    averageRating: reviewCount > 0 ? round1(ratingSum / reviewCount) : null,
  };
}

export async function getSuperAdminAnalyticsRevenueByRestaurant(
  market: Market,
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsRevenueByRestaurantDto> {
  const window = resolveAnalyticsWindow(market, query);

  const [outlets, orderGroups] = await Promise.all([
    prisma.outlet.findMany({
      where: { market, status: "active" },
      select: { id: true, name: true, city: true },
    }),
    prisma.order.groupBy({
      by: ["outletId"],
      where: {
        market,
        placedAt: { gte: window.start, lt: window.end },
        status: { notIn: NON_REVENUE_STATUSES },
      },
      _sum: { totalMinor: true },
      _count: { _all: true },
    }),
  ]);

  const byOutlet = new Map(
    orderGroups.map((row) => [
      row.outletId,
      { revenueMinor: row._sum.totalMinor ?? 0, orders: row._count._all },
    ]),
  );
  const totalRevenueMinor = orderGroups.reduce(
    (sum, row) => sum + (row._sum.totalMinor ?? 0),
    0,
  );

  const restaurants = outlets
    .map((outlet) => {
      const stats = byOutlet.get(outlet.id);
      const revenueMinor = stats?.revenueMinor ?? 0;
      return {
        outletId: outlet.id,
        name: outlet.name,
        location: outlet.city,
        orders: stats?.orders ?? 0,
        revenueMinor,
        percentOfTotal: percentOf(revenueMinor, totalRevenueMinor),
      };
    })
    .sort((a, b) => b.revenueMinor - a.revenueMinor || b.orders - a.orders);

  return {
    currencyCode: currencyFor(market),
    resolvedRange: resolvedRangeDto(window),
    totalRevenueMinor,
    restaurants,
  };
}

export type BrandAccumulator = {
  brandId: string;
  brandName: string;
  orderIds: Set<string>;
  revenueMinor: number;
  // Revenue per outlet, to surface each brand's top outlet.
  revenueByOutlet: Map<string, number>;
};

export function aggregateByBrand(
  orders: OrderRow[],
): Map<string, BrandAccumulator> {
  const byBrand = new Map<string, BrandAccumulator>();
  for (const order of orders) {
    for (const item of order.items) {
      let acc = byBrand.get(item.brandId);
      if (!acc) {
        acc = {
          brandId: item.brandId,
          brandName: item.brandName,
          orderIds: new Set(),
          revenueMinor: 0,
          revenueByOutlet: new Map(),
        };
        byBrand.set(item.brandId, acc);
      }
      acc.orderIds.add(order.id);
      acc.revenueMinor += item.lineTotalMinor;
      acc.revenueByOutlet.set(
        order.outletId,
        (acc.revenueByOutlet.get(order.outletId) ?? 0) + item.lineTotalMinor,
      );
    }
  }
  return byBrand;
}

export async function getSuperAdminAnalyticsOrdersByKitchen(
  market: Market,
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsOrdersByKitchenDto> {
  const window = resolveAnalyticsWindow(market, query);
  const orders = await loadOrders(market, window);
  const byBrand = aggregateByBrand(orders);

  const totalBrandOrders = [...byBrand.values()].reduce(
    (sum, brand) => sum + brand.orderIds.size,
    0,
  );

  const kitchens = [...byBrand.values()]
    .map((brand) => ({
      brandId: brand.brandId,
      brandName: brand.brandName,
      orders: brand.orderIds.size,
      revenueMinor: brand.revenueMinor,
      percentOfTotal: percentOf(brand.orderIds.size, totalBrandOrders),
    }))
    .sort((a, b) => b.orders - a.orders || b.revenueMinor - a.revenueMinor);

  return {
    currencyCode: currencyFor(market),
    resolvedRange: resolvedRangeDto(window),
    totalOrders: orders.length,
    kitchens,
  };
}

export async function getSuperAdminAnalyticsBrandPerformance(
  market: Market,
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsBrandPerformanceDto> {
  const window = resolveAnalyticsWindow(market, query);

  const [orders, prevOrders, ratingGroups, outlets] = await Promise.all([
    loadOrders(market, window),
    prisma.order.findMany({
      where: {
        market,
        placedAt: { gte: window.prevStart, lt: window.prevEnd },
        status: { notIn: NON_REVENUE_STATUSES },
      },
      select: { items: { select: { brandId: true, lineTotalMinor: true } } },
    }),
    prisma.customerFeedback.groupBy({
      by: ["brandId"],
      where: {
        outlet: { market },
        status: { not: "hidden" },
        createdAt: { gte: window.start, lt: window.end },
      },
      _avg: { rating: true },
    }),
    prisma.outlet.findMany({
      where: { market },
      select: { id: true, name: true },
    }),
  ]);

  const byBrand = aggregateByBrand(orders);

  const prevRevenueByBrand = new Map<string, number>();
  for (const order of prevOrders) {
    for (const item of order.items) {
      prevRevenueByBrand.set(
        item.brandId,
        (prevRevenueByBrand.get(item.brandId) ?? 0) + item.lineTotalMinor,
      );
    }
  }
  const ratingByBrand = new Map(
    ratingGroups.map((row) => [row.brandId, round1(row._avg.rating)]),
  );
  const outletNames = new Map(outlets.map((o) => [o.id, o.name]));

  const brands = [...byBrand.values()]
    .map((brand) => {
      const orderCount = brand.orderIds.size;
      const topOutletEntry = [...brand.revenueByOutlet.entries()].sort(
        (a, b) => b[1] - a[1],
      )[0];
      const prevRevenue = prevRevenueByBrand.get(brand.brandId) ?? 0;
      return {
        brandId: brand.brandId,
        brandName: brand.brandName,
        orders: orderCount,
        revenueMinor: brand.revenueMinor,
        avgOrderMinor:
          orderCount > 0 ? Math.round(brand.revenueMinor / orderCount) : 0,
        topOutlet: topOutletEntry
          ? {
              outletId: topOutletEntry[0],
              name: outletNames.get(topOutletEntry[0]) ?? "—",
            }
          : null,
        rating: ratingByBrand.get(brand.brandId) ?? null,
        revenueDeltaPct:
          prevRevenue > 0
            ? Math.round(
                ((brand.revenueMinor - prevRevenue) / prevRevenue) * 1000,
              ) / 10
            : null,
      };
    })
    .sort((a, b) => b.revenueMinor - a.revenueMinor);

  return {
    currencyCode: currencyFor(market),
    resolvedRange: resolvedRangeDto(window),
    brands,
  };
}

// Per-store cards (FR-149 / FR-150) — orders, revenue, and rating scoped to the
// window, with each outlet's lifecycle status badge. Shared by the analytics
// store-cards strip and the Store-wise directory.
export async function getSuperAdminAnalyticsStoreCards(
  market: Market,
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsStoreCardsDto> {
  const window = resolveAnalyticsWindow(market, query);

  const [outlets, orderGroups, ratingGroups] = await Promise.all([
    prisma.outlet.findMany({
      where: { market },
      select: { id: true, name: true, city: true, status: true },
    }),
    prisma.order.groupBy({
      by: ["outletId"],
      where: {
        market,
        placedAt: { gte: window.start, lt: window.end },
        status: { notIn: NON_REVENUE_STATUSES },
      },
      _sum: { totalMinor: true },
      _count: { _all: true },
    }),
    prisma.customerFeedback.groupBy({
      by: ["outletId"],
      where: {
        outlet: { market },
        status: { not: "hidden" },
        createdAt: { gte: window.start, lt: window.end },
      },
      _avg: { rating: true },
      _count: { _all: true },
    }),
  ]);

  const byOutlet = new Map(
    orderGroups.map((row) => [
      row.outletId,
      { revenueMinor: row._sum.totalMinor ?? 0, orders: row._count._all },
    ]),
  );
  const ratingByOutlet = new Map(
    ratingGroups.map((row) => [
      row.outletId,
      { rating: round1(row._avg.rating), reviewCount: row._count._all },
    ]),
  );

  const currencyCode = currencyFor(market);
  const stores = outlets
    .map((outlet) => {
      const stats = byOutlet.get(outlet.id);
      const rating = ratingByOutlet.get(outlet.id);
      return {
        outletId: outlet.id,
        name: outlet.name,
        location: outlet.city,
        status: outlet.status as SuperAdminAnalyticsStoreStatus,
        currencyCode,
        orders: stats?.orders ?? 0,
        revenueMinor: stats?.revenueMinor ?? 0,
        rating: rating?.rating ?? null,
        reviewCount: rating?.reviewCount ?? 0,
      };
    })
    .sort((a, b) => b.revenueMinor - a.revenueMinor || b.orders - a.orders);

  return { resolvedRange: resolvedRangeDto(window), stores };
}

/* --------------------------------------------------- Store-wise detail */

const FULFILMENT_LABELS = {
  dine_in: "Dine In",
  takeaway: "Takeaway",
  delivery: "Delivery",
  pre_order: "Pre-Order",
} as const;

function fulfilmentBucket(
  order: OrderRow,
): keyof typeof FULFILMENT_LABELS {
  if (order.hasPreOrder) return "pre_order";
  switch (order.fulfillmentType) {
    case "delivery":
      return "delivery";
    case "pickup":
      return "takeaway";
    case "walk_in":
    default:
      return "dine_in";
  }
}

type ItemAccumulator = {
  menuItemId: string | null;
  itemName: string;
  brandName: string;
  orderIds: Set<string>;
  quantity: number;
  revenueMinor: number;
};

function topItemsFromOrders(
  orders: OrderRow[],
  ratings: Map<string, { averageRating: number | null }>,
): SuperAdminAnalyticsTopItemDto[] {
  const byItem = new Map<string, ItemAccumulator>();
  for (const order of orders) {
    for (const item of order.items) {
      const key = item.menuItemId ?? `name:${item.brandId}:${item.itemName}`;
      let acc = byItem.get(key);
      if (!acc) {
        acc = {
          menuItemId: item.menuItemId,
          itemName: item.itemName,
          brandName: item.brandName,
          orderIds: new Set(),
          quantity: 0,
          revenueMinor: 0,
        };
        byItem.set(key, acc);
      }
      acc.orderIds.add(order.id);
      acc.quantity += item.quantity;
      acc.revenueMinor += item.lineTotalMinor;
    }
  }

  return [...byItem.values()]
    .map((item) => ({
      menuItemId: item.menuItemId,
      itemName: item.itemName,
      brandName: item.brandName,
      orders: item.orderIds.size,
      quantity: item.quantity,
      revenueMinor: item.revenueMinor,
      averageRating: item.menuItemId
        ? (ratings.get(item.menuItemId)?.averageRating ?? null)
        : null,
    }))
    .sort((a, b) => b.revenueMinor - a.revenueMinor);
}

// "YYYY-MM" of the current calendar month in the market's timezone.
function currentMonthKey(market: Market): string {
  return formatZonedDateOnly(new Date(), marketTimezone(market)).slice(0, 7);
}

function shiftMonth(monthKey: string, delta: number): string {
  const [year = 0, month = 1] = monthKey.split("-").map(Number);
  const zeroBased = year * 12 + (month - 1) + delta;
  const newYear = Math.floor(zeroBased / 12);
  const newMonth = (zeroBased % 12) + 1;
  return `${newYear}-${String(newMonth).padStart(2, "0")}`;
}

function monthWindow(
  market: Market,
  monthKey: string,
): { start: Date; end: Date } {
  const tz = marketTimezone(market);
  const start = resolveZonedDateTime(`${monthKey}-01`, "00:00", tz);
  const end = resolveZonedDateTime(`${shiftMonth(monthKey, 1)}-01`, "00:00", tz);
  return { start, end };
}

export async function getSuperAdminAnalyticsStoreDetail(
  market: Market,
  outletId: string,
  query: SuperAdminAnalyticsQuery,
): Promise<SuperAdminAnalyticsStoreDetailDto> {
  const window = resolveAnalyticsWindow(market, query);

  const outlet = await prisma.outlet.findFirst({
    where: { id: outletId, market },
    select: { id: true, name: true, city: true, status: true },
  });
  if (!outlet) {
    throw new NotFoundError("Outlet not found in this market.");
  }

  const monthKeys = Array.from({ length: 6 }, (_, index) =>
    shiftMonth(currentMonthKey(market), index - 5),
  );

  const [
    orders,
    itemRatingGroups,
    ratingGroups,
    brandRatingGroups,
    prevBrandRatingGroups,
    newCustomerWindowIds,
    trendPoints,
  ] = await Promise.all([
    loadOrders(market, window, outletId),
    // Per-menu-item ratings within the window, for the Top Sold Items table.
    prisma.customerFeedbackItem.groupBy({
      by: ["menuItemId"],
      where: {
        menuItemId: { not: null },
        createdAt: { gte: window.start, lt: window.end },
        feedback: { outletId, status: { not: "hidden" } },
      },
      _avg: { rating: true },
    }),
    // Rating distribution (histogram) + satisfaction for the outlet, in-window.
    prisma.customerFeedback.groupBy({
      by: ["rating"],
      where: {
        outletId,
        status: { not: "hidden" },
        createdAt: { gte: window.start, lt: window.end },
      },
      _count: { _all: true },
    }),
    // Per-brand ratings this window and the prior window, for the Δ column.
    prisma.customerFeedback.groupBy({
      by: ["brandId"],
      where: {
        outletId,
        status: { not: "hidden" },
        createdAt: { gte: window.start, lt: window.end },
      },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.customerFeedback.groupBy({
      by: ["brandId"],
      where: {
        outletId,
        status: { not: "hidden" },
        createdAt: { gte: window.prevStart, lt: window.prevEnd },
      },
      _avg: { rating: true },
    }),
    // Distinct customers placing their first-ever order at this outlet inside
    // the window — used to split new vs repeat below.
    prisma.order.findMany({
      where: {
        outletId,
        userId: { not: null },
        placedAt: { gte: window.start, lt: window.end },
        status: { notIn: NON_REVENUE_STATUSES },
      },
      select: { userId: true },
      distinct: ["userId"],
    }),
    Promise.all(
      monthKeys.map(async (monthKey) => {
        const { start, end } = monthWindow(market, monthKey);
        const aggregate = await prisma.order.aggregate({
          where: {
            outletId,
            placedAt: { gte: start, lt: end },
            status: { notIn: NON_REVENUE_STATUSES },
          },
          _sum: { totalMinor: true },
          _count: { _all: true },
        });
        const monthIndex = Number(monthKey.split("-")[1]) - 1;
        return {
          month: monthKey,
          label: SHORT_MONTH[monthIndex] ?? monthKey,
          amountMinor: aggregate._sum.totalMinor ?? 0,
          orders: aggregate._count._all,
          isCurrent: monthKey === currentMonthKey(market),
        };
      }),
    ),
  ]);

  // KPIs.
  let revenueMinor = 0;
  let itemsRevenueMinor = 0;
  for (const order of orders) {
    revenueMinor += order.totalMinor;
    for (const item of order.items) itemsRevenueMinor += item.lineTotalMinor;
  }
  const totalOrders = orders.length;

  // New vs repeat: a customer who ordered in the window is "new" when they have
  // no earlier order at this outlet, "repeat" otherwise.
  const windowCustomerIds = newCustomerWindowIds
    .map((row) => row.userId)
    .filter((id): id is string => id != null);
  const repeatCustomers =
    windowCustomerIds.length > 0
      ? await prisma.order
          .findMany({
            where: {
              outletId,
              userId: { in: windowCustomerIds },
              placedAt: { lt: window.start },
              status: { notIn: NON_REVENUE_STATUSES },
            },
            select: { userId: true },
            distinct: ["userId"],
          })
          .then((rows) => rows.length)
      : 0;
  const newCustomers = windowCustomerIds.length - repeatCustomers;

  // Satisfaction + NPS histogram.
  let promoters = 0;
  let detractors = 0;
  let reviewCount = 0;
  let ratingSum = 0;
  const histogramCounts = new Map<number, number>();
  for (const group of ratingGroups) {
    const count = group._count._all;
    reviewCount += count;
    ratingSum += group.rating * count;
    histogramCounts.set(group.rating, count);
    if (group.rating >= 5) promoters += count;
    else if (group.rating <= 3) detractors += count;
  }
  const ratingHistogram = [1, 2, 3, 4, 5].map((rating) => ({
    rating,
    count: histogramCounts.get(rating) ?? 0,
  }));

  // Kitchen (brand) revenue breakdown.
  const byBrand = aggregateByBrand(orders);
  const brandRevenueTotal = [...byBrand.values()].reduce(
    (sum, brand) => sum + brand.revenueMinor,
    0,
  );
  const kitchenRevenue = [...byBrand.values()]
    .map((brand) => ({
      brandId: brand.brandId,
      brandName: brand.brandName,
      orders: brand.orderIds.size,
      revenueMinor: brand.revenueMinor,
      percentOfTotal: percentOf(brand.revenueMinor, brandRevenueTotal),
    }))
    .sort((a, b) => b.revenueMinor - a.revenueMinor);

  // Fulfilment mix.
  const fulfilmentCounts = new Map<keyof typeof FULFILMENT_LABELS, number>();
  for (const order of orders) {
    const bucket = fulfilmentBucket(order);
    fulfilmentCounts.set(bucket, (fulfilmentCounts.get(bucket) ?? 0) + 1);
  }
  const fulfilmentMix = (
    Object.keys(FULFILMENT_LABELS) as (keyof typeof FULFILMENT_LABELS)[]
  ).map((type) => {
    const count = fulfilmentCounts.get(type) ?? 0;
    return {
      type,
      label: FULFILMENT_LABELS[type],
      orders: count,
      percentOfTotal: percentOf(count, totalOrders),
    };
  });

  // Top items.
  const itemRatings = new Map(
    itemRatingGroups
      .filter((row) => row.menuItemId)
      .map((row) => [
        row.menuItemId as string,
        { averageRating: round1(row._avg.rating) },
      ]),
  );
  const topItems = topItemsFromOrders(orders, itemRatings);

  // Kitchen ratings with Δ vs the prior window.
  const prevRatingByBrand = new Map(
    prevBrandRatingGroups.map((row) => [row.brandId, row._avg.rating]),
  );
  const kitchenRatings = brandRatingGroups
    .map((row) => {
      const current = row._avg.rating;
      const prev = prevRatingByBrand.get(row.brandId) ?? null;
      const brandName =
        byBrand.get(row.brandId)?.brandName ??
        kitchenRevenue.find((k) => k.brandId === row.brandId)?.brandName ??
        "—";
      return {
        brandId: row.brandId,
        brandName,
        averageRating: round1(current),
        reviewCount: row._count._all,
        deltaVsLastPeriod:
          current != null && prev != null
            ? Math.round((current - prev) * 10) / 10
            : null,
      };
    })
    .sort((a, b) => (b.averageRating ?? -1) - (a.averageRating ?? -1));

  return {
    outlet: {
      id: outlet.id,
      name: outlet.name,
      location: outlet.city,
      status: outlet.status as SuperAdminAnalyticsStoreStatus,
      currencyCode: currencyFor(market),
    },
    resolvedRange: resolvedRangeDto(window),
    kpis: {
      revenueMinor,
      itemsRevenueMinor,
      additionalChargesMinor: revenueMinor - itemsRevenueMinor,
      totalOrders,
      avgOrderMinor: totalOrders > 0 ? Math.round(revenueMinor / totalOrders) : 0,
      rating: reviewCount > 0 ? round1(ratingSum / reviewCount) : null,
      reviewCount,
      newCustomers,
      repeatCustomers,
      nps: npsFromCounts(promoters, detractors, reviewCount),
    },
    kitchenRevenue,
    fulfilmentMix,
    ratingHistogram,
    topItems,
    kitchenRatings,
    trend: trendPoints,
  };
}

export function csvCell(value: string | number | null | undefined): string {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

// CSV export for a single store (FR-159) — mirrors the Top Sold Items table,
// the richest tabular surface on the drill-down, sorted by revenue.
export async function exportSuperAdminAnalyticsStoreCsv(
  market: Market,
  outletId: string,
  query: SuperAdminAnalyticsQuery,
): Promise<string> {
  const detail = await getSuperAdminAnalyticsStoreDetail(market, outletId, query);

  const header = [
    "Item",
    "Brand",
    "Orders",
    "Quantity",
    "Currency",
    "Revenue (minor)",
    "Avg Rating",
  ];

  const lines = detail.topItems.map((item) =>
    [
      item.itemName,
      item.brandName,
      item.orders,
      item.quantity,
      detail.outlet.currencyCode,
      item.revenueMinor,
      item.averageRating ?? "",
    ]
      .map(csvCell)
      .join(","),
  );

  return [header.map(csvCell).join(","), ...lines].join("\n");
}
