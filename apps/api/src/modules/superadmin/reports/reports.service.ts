import { prisma, type Market, type OrderStatus } from "@repo/db";
import type {
  SuperAdminSalesReportByBrandDto,
  SuperAdminSalesReportFeedbackByBrandDto,
  SuperAdminSalesReportKpisDto,
  SuperAdminSalesReportPreorderMode,
  SuperAdminSalesReportPreorderStatus,
  SuperAdminSalesReportPreorderSummaryDto,
  SuperAdminSalesReportQuery,
  SuperAdminSalesReportRange,
  SuperAdminSalesReportResolvedRangeDto,
  SuperAdminSalesReportStorePerformanceDto,
  SuperAdminSalesReportTopItemsDto,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { formatZonedDateOnly, resolveZonedDateTime } from "@/lib/timezone.js";
import {
  aggregateByBrand,
  csvCell,
  currencyFor,
  loadOrders,
  npsFromCounts,
  percentOf,
  round1,
  type OrderRow,
} from "@/modules/superadmin/analytics/analytics.service.js";

// The Super Admin Sales Report (SA-08) is COUNTRY-SCOPED: each market is a
// separate stack with its own database, so every query filters `where: { market }`
// for the one market resolved from the request context. There is no by-market
// endpoint and no market filter — the single market *is* the report's scope
// (FR-175 / FR-180). This module builds directly on Phase 3's analytics engine:
// `loadOrders` / `aggregateByBrand` and friends are shared so the two surfaces
// compute revenue, brand rollups, and NPS identically.

// Cancelled/refunded orders never contribute to revenue. Mirrors the analytics
// and dashboard modules so every surface agrees on what "revenue" means.
const NON_REVENUE_STATUSES: OrderStatus[] = [
  "cancelled",
  "refunded",
];

const PREORDER_MODE_LABELS: Record<SuperAdminSalesReportPreorderMode, string> = {
  advance: "Advance",
  pay_later: "Pay Later",
  both: "Advance + Pay Later",
};

const PREORDER_STATUS_LABELS: Record<
  SuperAdminSalesReportPreorderStatus,
  string
> = {
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  pending: "Pending",
};

function marketTimezone(market: Market): string {
  return marketDefaults[market].timezone;
}

function addCalendarDays(dateStr: string, days: number): string {
  return new Date(Date.parse(`${dateStr}T00:00:00.000Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

// Day-of-week (0=Sun…6=Sat) for a calendar date, read in UTC. Used to align the
// "This Week" preset to a Monday start.
function utcDayOfWeek(dateStr: string): number {
  return new Date(Date.parse(`${dateStr}T00:00:00.000Z`)).getUTCDay();
}

function shiftMonth(monthKey: string, delta: number): string {
  const [year = 0, month = 1] = monthKey.split("-").map(Number);
  const zeroBased = year * 12 + (month - 1) + delta;
  const newYear = Math.floor(zeroBased / 12);
  const newMonth = (zeroBased % 12) + 1;
  return `${newYear}-${String(newMonth).padStart(2, "0")}`;
}

type ReportWindow = {
  // Half-open instant window [start, end) in UTC, derived from the market zone.
  start: Date;
  end: Date;
  // Inclusive calendar-day bounds echoed back to the UI for labelling.
  fromDate: string;
  toDate: string;
  range: SuperAdminSalesReportRange;
};

// Resolve a This Week / This Month / 3 Months / Custom preset to a concrete
// calendar-day window in the market timezone (FR-180). `week`/`month` are
// calendar-aligned (Monday start / 1st of month); `3m` spans the current and
// prior two calendar months. All presets end on "today" inclusive.
function resolveReportWindow(
  market: Market,
  query: SuperAdminSalesReportQuery,
): ReportWindow {
  const tz = marketTimezone(market);
  const todayStr = formatZonedDateOnly(new Date(), tz);
  const monthKey = todayStr.slice(0, 7);

  let fromDate: string;
  let toDate: string;
  switch (query.range) {
    case "week": {
      // ISO week: Monday-aligned. (utcDay + 6) % 7 = days since Monday.
      const daysSinceMonday = (utcDayOfWeek(todayStr) + 6) % 7;
      fromDate = addCalendarDays(todayStr, -daysSinceMonday);
      toDate = todayStr;
      break;
    }
    case "month":
      fromDate = `${monthKey}-01`;
      toDate = todayStr;
      break;
    case "3m":
      fromDate = `${shiftMonth(monthKey, -2)}-01`;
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

  return { start, end, fromDate, toDate, range: query.range };
}

function resolvedRangeDto(
  window: ReportWindow,
): SuperAdminSalesReportResolvedRangeDto {
  return { range: window.range, from: window.fromDate, to: window.toDate };
}

function revenueOf(orders: OrderRow[]): number {
  return orders.reduce((sum, order) => sum + order.totalMinor, 0);
}

/* --------------------------------------------------------------------- KPIs */

export async function getSuperAdminSalesReportKpis(
  market: Market,
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportKpisDto> {
  const window = resolveReportWindow(market, query);

  const [orders, giftCardSales, ratingGroups] = await Promise.all([
    loadOrders(market, window),
    // Gift-card revenue = face value of cards purchased in the window — the cash
    // they brought in, independent of order revenue (FR-173).
    prisma.giftCard.aggregate({
      where: { market, purchasedAt: { gte: window.start, lt: window.end } },
      _sum: { initialBalanceMinor: true },
    }),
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

  const revenueMinor = revenueOf(orders);
  const totalOrders = orders.length;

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
    totalOrders,
    avgOrderMinor: totalOrders > 0 ? Math.round(revenueMinor / totalOrders) : 0,
    giftCardRevenueMinor: giftCardSales._sum.initialBalanceMinor ?? 0,
    nps: npsFromCounts(promoters, detractors, reviewCount),
    npsResponses: reviewCount,
    averageRating: reviewCount > 0 ? round1(ratingSum / reviewCount) : null,
  };
}

/* ----------------------------------------------------------------- By brand */

export async function getSuperAdminSalesReportByBrand(
  market: Market,
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportByBrandDto> {
  const window = resolveReportWindow(market, query);
  const orders = await loadOrders(market, window);
  const byBrand = aggregateByBrand(orders);

  const totalRevenueMinor = [...byBrand.values()].reduce(
    (sum, brand) => sum + brand.revenueMinor,
    0,
  );

  const brands = [...byBrand.values()]
    .map((brand) => {
      const orderCount = brand.orderIds.size;
      return {
        brandId: brand.brandId,
        brandName: brand.brandName,
        orders: orderCount,
        revenueMinor: brand.revenueMinor,
        avgOrderMinor:
          orderCount > 0 ? Math.round(brand.revenueMinor / orderCount) : 0,
        percentOfTotal: percentOf(brand.revenueMinor, totalRevenueMinor),
      };
    })
    .sort((a, b) => b.revenueMinor - a.revenueMinor || b.orders - a.orders);

  return {
    currencyCode: currencyFor(market),
    resolvedRange: resolvedRangeDto(window),
    totalRevenueMinor,
    brands,
  };
}

/* --------------------------------------------------------------- Top items */

const TOP_ITEMS_LIMIT = 25;

type TopItemAccumulator = {
  menuItemId: string | null;
  itemName: string;
  brandName: string;
  outletId: string;
  orderIds: Set<string>;
  quantity: number;
  revenueMinor: number;
};

export async function getSuperAdminSalesReportTopItems(
  market: Market,
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportTopItemsDto> {
  const window = resolveReportWindow(market, query);

  const [orders, outlets, itemRatingGroups] = await Promise.all([
    loadOrders(market, window),
    prisma.outlet.findMany({
      where: { market },
      select: { id: true, name: true },
    }),
    // Per-menu-item ratings within the window for this country, for the Rating
    // column. Rating is per item (across outlets), not per outlet-item pair.
    prisma.customerFeedbackItem.groupBy({
      by: ["menuItemId"],
      where: {
        menuItemId: { not: null },
        createdAt: { gte: window.start, lt: window.end },
        feedback: { outlet: { market }, status: { not: "hidden" } },
      },
      _avg: { rating: true },
    }),
  ]);

  const outletNames = new Map(outlets.map((o) => [o.id, o.name]));
  const itemRatings = new Map(
    itemRatingGroups
      .filter((row) => row.menuItemId)
      .map((row) => [row.menuItemId as string, round1(row._avg.rating)]),
  );

  // Rows are keyed by (outlet, item) so each line names a concrete outlet — an
  // item sold at two outlets appears as two rows (FR-176).
  const byKey = new Map<string, TopItemAccumulator>();
  for (const order of orders) {
    for (const item of order.items) {
      const itemKey =
        item.menuItemId ?? `name:${item.brandId}:${item.itemName}`;
      const key = `${order.outletId}::${itemKey}`;
      let acc = byKey.get(key);
      if (!acc) {
        acc = {
          menuItemId: item.menuItemId,
          itemName: item.itemName,
          brandName: item.brandName,
          outletId: order.outletId,
          orderIds: new Set(),
          quantity: 0,
          revenueMinor: 0,
        };
        byKey.set(key, acc);
      }
      acc.orderIds.add(order.id);
      acc.quantity += item.quantity;
      acc.revenueMinor += item.lineTotalMinor;
    }
  }

  const items = [...byKey.values()]
    .sort((a, b) => b.revenueMinor - a.revenueMinor || b.quantity - a.quantity)
    .slice(0, TOP_ITEMS_LIMIT)
    .map((acc, index) => ({
      rank: index + 1,
      menuItemId: acc.menuItemId,
      itemName: acc.itemName,
      brandName: acc.brandName,
      outletId: acc.outletId,
      outletName: outletNames.get(acc.outletId) ?? "—",
      orders: acc.orderIds.size,
      quantity: acc.quantity,
      revenueMinor: acc.revenueMinor,
      averageRating: acc.menuItemId
        ? (itemRatings.get(acc.menuItemId) ?? null)
        : null,
    }));

  return {
    currencyCode: currencyFor(market),
    resolvedRange: resolvedRangeDto(window),
    items,
  };
}

/* -------------------------------------------------------- Store performance */

export async function getSuperAdminSalesReportStorePerformance(
  market: Market,
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportStorePerformanceDto> {
  const window = resolveReportWindow(market, query);

  const [outlets, orderGroups, ratingGroups] = await Promise.all([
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
  const totalRevenueMinor = orderGroups.reduce(
    (sum, row) => sum + (row._sum.totalMinor ?? 0),
    0,
  );

  const stores = outlets
    .map((outlet) => {
      const stats = byOutlet.get(outlet.id);
      const rating = ratingByOutlet.get(outlet.id);
      return {
        outletId: outlet.id,
        name: outlet.name,
        location: outlet.city,
        revenueMinor: stats?.revenueMinor ?? 0,
        orders: stats?.orders ?? 0,
        rating: rating?.rating ?? null,
        reviewCount: rating?.reviewCount ?? 0,
      };
    })
    .sort((a, b) => b.revenueMinor - a.revenueMinor || b.orders - a.orders);

  return {
    currencyCode: currencyFor(market),
    resolvedRange: resolvedRangeDto(window),
    totalRevenueMinor,
    stores,
  };
}

/* ------------------------------------------------------- Feedback by brand */

export async function getSuperAdminSalesReportFeedbackByBrand(
  market: Market,
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportFeedbackByBrandDto> {
  const window = resolveReportWindow(market, query);

  const [ratingGroups, positiveGroups, negativeReviews] = await Promise.all([
    prisma.customerFeedback.groupBy({
      by: ["brandId"],
      where: {
        outlet: { market },
        status: { not: "hidden" },
        createdAt: { gte: window.start, lt: window.end },
      },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.customerFeedback.groupBy({
      by: ["brandId"],
      where: {
        outlet: { market },
        status: { not: "hidden" },
        createdAt: { gte: window.start, lt: window.end },
        rating: { gte: 4 },
      },
      _count: { _all: true },
    }),
    // Latest low-rating free-text review per brand stands in as the "top
    // complaint" sample (FR-178). There is no complaint-category model, so the
    // most recent ≤2★ comment is the most representative signal available.
    prisma.customerFeedback.findMany({
      where: {
        outlet: { market },
        status: { not: "hidden" },
        createdAt: { gte: window.start, lt: window.end },
        rating: { lte: 2 },
        reviewText: { not: null },
      },
      select: { brandId: true, reviewText: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const brandIds = ratingGroups.map((row) => row.brandId);
  const brands = await prisma.brand.findMany({
    where: { id: { in: brandIds } },
    select: { id: true, name: true },
  });
  const brandNames = new Map(brands.map((b) => [b.id, b.name]));

  const positiveByBrand = new Map(
    positiveGroups.map((row) => [row.brandId, row._count._all]),
  );
  const topComplaintByBrand = new Map<string, string>();
  for (const review of negativeReviews) {
    if (review.reviewText && !topComplaintByBrand.has(review.brandId)) {
      topComplaintByBrand.set(review.brandId, review.reviewText);
    }
  }

  const rows = ratingGroups
    .map((row) => {
      const reviewCount = row._count._all;
      const positive = positiveByBrand.get(row.brandId) ?? 0;
      return {
        brandId: row.brandId,
        brandName: brandNames.get(row.brandId) ?? "—",
        averageRating: round1(row._avg.rating),
        reviewCount,
        percentPositive: percentOf(positive, reviewCount),
        topComplaint: topComplaintByBrand.get(row.brandId) ?? null,
      };
    })
    .sort((a, b) => b.reviewCount - a.reviewCount);

  return { resolvedRange: resolvedRangeDto(window), brands: rows };
}

/* -------------------------------------------------------- Pre-order summary */

export async function getSuperAdminSalesReportPreorderSummary(
  market: Market,
  query: SuperAdminSalesReportQuery,
): Promise<SuperAdminSalesReportPreorderSummaryDto> {
  const window = resolveReportWindow(market, query);

  const preOrders = await prisma.preOrder.findMany({
    where: {
      order: {
        market,
        placedAt: { gte: window.start, lt: window.end },
      },
    },
    select: {
      mode: true,
      reconfirmedAt: true,
      cancelledAt: true,
      order: { select: { totalMinor: true, status: true } },
    },
  });

  const totalPreOrders = preOrders.length;
  const modeCounts: Record<SuperAdminSalesReportPreorderMode, number> = {
    advance: 0,
    pay_later: 0,
    both: 0,
  };
  const statusCounts: Record<SuperAdminSalesReportPreorderStatus, number> = {
    confirmed: 0,
    cancelled: 0,
    pending: 0,
  };
  let preOrderRevenueMinor = 0;

  for (const preOrder of preOrders) {
    modeCounts[preOrder.mode] += 1;

    if (preOrder.cancelledAt != null) statusCounts.cancelled += 1;
    else if (preOrder.reconfirmedAt != null) statusCounts.confirmed += 1;
    else statusCounts.pending += 1;

    if (!NON_REVENUE_STATUSES.includes(preOrder.order.status)) {
      preOrderRevenueMinor += preOrder.order.totalMinor;
    }
  }

  const modeBreakdown = (
    Object.keys(modeCounts) as SuperAdminSalesReportPreorderMode[]
  ).map((key) => ({
    key,
    label: PREORDER_MODE_LABELS[key],
    count: modeCounts[key],
    percent: percentOf(modeCounts[key], totalPreOrders),
  }));

  const statusBreakdown = (
    Object.keys(statusCounts) as SuperAdminSalesReportPreorderStatus[]
  ).map((key) => ({
    key,
    label: PREORDER_STATUS_LABELS[key],
    count: statusCounts[key],
    percent: percentOf(statusCounts[key], totalPreOrders),
  }));

  return {
    currencyCode: currencyFor(market),
    resolvedRange: resolvedRangeDto(window),
    totalPreOrders,
    preOrderRevenueMinor,
    modeBreakdown,
    statusBreakdown,
  };
}

/* --------------------------------------------------------------- CSV export */

// Multi-section CSV mirroring the on-screen report (FR-181): KPIs, by-brand,
// store performance, and top items, each as its own labelled block.
export async function exportSuperAdminSalesReportCsv(
  market: Market,
  query: SuperAdminSalesReportQuery,
): Promise<string> {
  const [kpis, byBrand, storePerformance, topItems] = await Promise.all([
    getSuperAdminSalesReportKpis(market, query),
    getSuperAdminSalesReportByBrand(market, query),
    getSuperAdminSalesReportStorePerformance(market, query),
    getSuperAdminSalesReportTopItems(market, query),
  ]);

  const currency = kpis.currencyCode;
  const row = (cells: (string | number | null | undefined)[]) =>
    cells.map(csvCell).join(",");
  const lines: string[] = [];

  lines.push(row(["Sales Report", `${kpis.resolvedRange.from} to ${kpis.resolvedRange.to}`]));
  lines.push("");

  lines.push(row(["KPIs"]));
  lines.push(row(["Metric", "Value"]));
  lines.push(row(["Currency", currency]));
  lines.push(row(["Total Revenue (minor)", kpis.revenueMinor]));
  lines.push(row(["Total Orders", kpis.totalOrders]));
  lines.push(row(["Avg Order Value (minor)", kpis.avgOrderMinor]));
  lines.push(row(["Gift Card Revenue (minor)", kpis.giftCardRevenueMinor]));
  lines.push(row(["NPS", kpis.nps ?? ""]));
  lines.push(row(["Avg Rating", kpis.averageRating ?? ""]));
  lines.push("");

  lines.push(row(["By Brand"]));
  lines.push(row(["Brand", "Orders", "Revenue (minor)", "Avg Order (minor)", "% of Total"]));
  for (const brand of byBrand.brands) {
    lines.push(
      row([
        brand.brandName,
        brand.orders,
        brand.revenueMinor,
        brand.avgOrderMinor,
        brand.percentOfTotal,
      ]),
    );
  }
  lines.push("");

  lines.push(row(["Store Performance"]));
  lines.push(row(["Store", "Location", "Revenue (minor)", "Orders", "Rating"]));
  for (const store of storePerformance.stores) {
    lines.push(
      row([
        store.name,
        store.location ?? "",
        store.revenueMinor,
        store.orders,
        store.rating ?? "",
      ]),
    );
  }
  lines.push("");

  lines.push(row(["Top Items"]));
  lines.push(
    row(["Rank", "Item", "Brand", "Outlet", "Orders", "Revenue (minor)", "Rating"]),
  );
  for (const item of topItems.items) {
    lines.push(
      row([
        item.rank,
        item.itemName,
        item.brandName,
        item.outletName,
        item.orders,
        item.revenueMinor,
        item.averageRating ?? "",
      ]),
    );
  }

  return lines.join("\n");
}
