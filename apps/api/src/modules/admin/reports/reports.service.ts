import { prisma, type Market, type OrderStatus } from "@repo/db";
import type {
  AdminReportByBrandDto,
  AdminReportItemFeedbackOverviewDto,
  AdminReportRange,
  AdminReportSalesQuery,
  AdminReportSummaryDto,
  AdminReportTopItemDto,
  AdminReportTopItemsDto,
  AdminReportTopItemsQuery,
  AdminReportTopItemsSort,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { formatZonedDateOnly, resolveZonedDateTime } from "@/lib/timezone.js";

// Cancelled/refunded orders never contribute to sales figures. Mirrors the
// dashboard module so the report and the dashboard agree on what "revenue" is.
const NON_REVENUE_STATUSES: OrderStatus[] = [
  "cancelled",
  "refunded",
];

type ReportWindow = {
  outletId: string;
  // Half-open instant window [start, end) in UTC, derived from the outlet zone.
  start: Date;
  end: Date;
  // Inclusive calendar-day bounds echoed back to the UI for labelling.
  fromDate: string;
  toDate: string;
  range: AdminReportRange;
};

function addCalendarDays(dateStr: string, days: number): string {
  return new Date(Date.parse(`${dateStr}T00:00:00.000Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

function startOfWeek(dateStr: string): string {
  // Monday-anchored week. Parsing a date-only string as UTC is safe here — we
  // only read the weekday, which is timezone-independent for a calendar date.
  const dayOfWeek = new Date(`${dateStr}T00:00:00.000Z`).getUTCDay();
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  return addCalendarDays(dateStr, -daysSinceMonday);
}

function startOfMonth(dateStr: string): string {
  return `${dateStr.slice(0, 7)}-01`;
}

async function resolveReportWindow(
  authorization: AuthorizationContext,
  query: { range: AdminReportRange; from?: string; to?: string },
): Promise<ReportWindow> {
  const outletId = resolveAdminOutletId(authorization);
  const outlet = await prisma.outlet.findUnique({
    where: { id: outletId },
    select: { timezone: true },
  });
  const timezone = outlet?.timezone ?? null;
  const todayStr = formatZonedDateOnly(new Date(), timezone);

  let fromDate: string;
  let toDate: string;
  switch (query.range) {
    case "today":
      fromDate = todayStr;
      toDate = todayStr;
      break;
    case "week":
      fromDate = startOfWeek(todayStr);
      toDate = todayStr;
      break;
    case "month":
      fromDate = startOfMonth(todayStr);
      toDate = todayStr;
      break;
    case "custom":
      // Validation guarantees both bounds are present for a custom range.
      fromDate = query.from ?? todayStr;
      toDate = query.to ?? todayStr;
      break;
  }

  const start = resolveZonedDateTime(fromDate, "00:00", timezone);
  // End is exclusive: the start of the day *after* the last included day.
  const end = resolveZonedDateTime(addCalendarDays(toDate, 1), "00:00", timezone);

  return { outletId, start, end, fromDate, toDate, range: query.range };
}

type ReportOrderRow = {
  id: string;
  totalMinor: number;
  items: {
    menuItemId: string | null;
    brandId: string;
    brandName: string;
    itemName: string;
    quantity: number;
    lineTotalMinor: number;
  }[];
};

async function loadReportOrders(window: ReportWindow): Promise<ReportOrderRow[]> {
  return prisma.order.findMany({
    where: {
      outletId: window.outletId,
      placedAt: { gte: window.start, lt: window.end },
      status: { notIn: NON_REVENUE_STATUSES },
    },
    select: {
      id: true,
      totalMinor: true,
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
}

type ItemRating = { averageRating: number | null; reviewCount: number };

// All-window item ratings for the outlet, keyed by menuItemId. Scoped to the same
// date window (by feedback creation) as the revenue figures for consistency.
async function loadItemRatings(
  window: ReportWindow,
): Promise<Map<string, ItemRating>> {
  const grouped = await prisma.customerFeedbackItem.groupBy({
    by: ["menuItemId"],
    where: {
      menuItemId: { not: null },
      createdAt: { gte: window.start, lt: window.end },
      feedback: { outletId: window.outletId, status: { not: "hidden" } },
    },
    _avg: { rating: true },
    _count: { _all: true },
  });

  const map = new Map<string, ItemRating>();
  for (const row of grouped) {
    if (!row.menuItemId) continue;
    map.set(row.menuItemId, {
      averageRating:
        row._avg.rating != null ? Math.round(row._avg.rating * 10) / 10 : null,
      reviewCount: row._count._all,
    });
  }
  return map;
}

type ItemAccumulator = {
  menuItemId: string | null;
  itemName: string;
  brandId: string;
  brandName: string;
  orderIds: Set<string>;
  quantity: number;
  revenueMinor: number;
};

type BrandAccumulator = {
  brandId: string;
  brandName: string;
  orderIds: Set<string>;
  revenueMinor: number;
};

type Aggregate = {
  // Full order total across the window (items + delivery, tax, and other charges).
  orderTotalMinor: number;
  // Item-line sales only — what the brand/item breakdowns sum to.
  itemsRevenueMinor: number;
  totalOrders: number;
  byItem: Map<string, ItemAccumulator>;
  byBrand: Map<string, BrandAccumulator>;
};

function aggregateOrders(orders: ReportOrderRow[]): Aggregate {
  const byItem = new Map<string, ItemAccumulator>();
  const byBrand = new Map<string, BrandAccumulator>();
  let orderTotalMinor = 0;
  let itemsRevenueMinor = 0;

  for (const order of orders) {
    orderTotalMinor += order.totalMinor;
    for (const item of order.items) {
      itemsRevenueMinor += item.lineTotalMinor;

      // Group by menu item when known, else fold by name+brand so deleted items
      // still surface (they just can't be drilled into).
      const itemKey = item.menuItemId ?? `name:${item.brandId}:${item.itemName}`;
      let itemAcc = byItem.get(itemKey);
      if (!itemAcc) {
        itemAcc = {
          menuItemId: item.menuItemId,
          itemName: item.itemName,
          brandId: item.brandId,
          brandName: item.brandName,
          orderIds: new Set(),
          quantity: 0,
          revenueMinor: 0,
        };
        byItem.set(itemKey, itemAcc);
      }
      itemAcc.orderIds.add(order.id);
      itemAcc.quantity += item.quantity;
      itemAcc.revenueMinor += item.lineTotalMinor;

      let brandAcc = byBrand.get(item.brandId);
      if (!brandAcc) {
        brandAcc = {
          brandId: item.brandId,
          brandName: item.brandName,
          orderIds: new Set(),
          revenueMinor: 0,
        };
        byBrand.set(item.brandId, brandAcc);
      }
      brandAcc.orderIds.add(order.id);
      brandAcc.revenueMinor += item.lineTotalMinor;
    }
  }

  return {
    orderTotalMinor,
    itemsRevenueMinor,
    totalOrders: orders.length,
    byItem,
    byBrand,
  };
}

export async function getAdminReportSummary(
  authorization: AuthorizationContext,
  market: Market,
  query: AdminReportSalesQuery,
): Promise<AdminReportSummaryDto> {
  const window = await resolveReportWindow(authorization, query);
  const orders = await loadReportOrders(window);
  const aggregate = aggregateOrders(orders);

  const topBrand = [...aggregate.byBrand.values()].sort(
    (a, b) => b.revenueMinor - a.revenueMinor,
  )[0];

  const avgOrderValueMinor =
    aggregate.totalOrders > 0
      ? Math.round(aggregate.orderTotalMinor / aggregate.totalOrders)
      : 0;

  return {
    currencyCode: marketDefaults[market].currency,
    resolvedRange: {
      range: window.range,
      from: window.fromDate,
      to: window.toDate,
    },
    totalRevenueMinor: aggregate.orderTotalMinor,
    itemsRevenueMinor: aggregate.itemsRevenueMinor,
    additionalChargesMinor: aggregate.orderTotalMinor - aggregate.itemsRevenueMinor,
    totalOrders: aggregate.totalOrders,
    avgOrderValueMinor,
    topBrand: topBrand
      ? {
          brandId: topBrand.brandId,
          brandName: topBrand.brandName,
          revenueMinor: topBrand.revenueMinor,
        }
      : null,
  };
}

function sortTopItems(
  items: AdminReportTopItemDto[],
  sort: AdminReportTopItemsSort,
): AdminReportTopItemDto[] {
  const sorted = [...items];
  switch (sort) {
    case "orders":
      sorted.sort((a, b) => b.orders - a.orders || b.revenueMinor - a.revenueMinor);
      break;
    case "rating":
      // Items without a rating sink to the bottom regardless of direction.
      sorted.sort(
        (a, b) =>
          (b.averageRating ?? -1) - (a.averageRating ?? -1) ||
          b.revenueMinor - a.revenueMinor,
      );
      break;
    case "revenue":
    default:
      sorted.sort((a, b) => b.revenueMinor - a.revenueMinor);
      break;
  }
  return sorted;
}

export async function getAdminReportTopItems(
  authorization: AuthorizationContext,
  market: Market,
  query: AdminReportTopItemsQuery,
): Promise<AdminReportTopItemsDto> {
  const window = await resolveReportWindow(authorization, query);
  const [orders, ratings] = await Promise.all([
    loadReportOrders(window),
    loadItemRatings(window),
  ]);
  const aggregate = aggregateOrders(orders);

  let items: AdminReportTopItemDto[] = [...aggregate.byItem.values()]
    .filter((item) => !query.brandId || item.brandId === query.brandId)
    .map((item) => {
      const rating = item.menuItemId ? ratings.get(item.menuItemId) : undefined;
      return {
        menuItemId: item.menuItemId,
        itemName: item.itemName,
        brandId: item.brandId,
        brandName: item.brandName,
        orders: item.orderIds.size,
        quantity: item.quantity,
        revenueMinor: item.revenueMinor,
        averageRating: rating?.averageRating ?? null,
      };
    });

  items = sortTopItems(items, query.sort);

  return {
    currencyCode: marketDefaults[market].currency,
    sort: query.sort,
    items,
  };
}

export async function getAdminReportByBrand(
  authorization: AuthorizationContext,
  market: Market,
  query: AdminReportSalesQuery,
): Promise<AdminReportByBrandDto> {
  const window = await resolveReportWindow(authorization, query);
  const orders = await loadReportOrders(window);
  const aggregate = aggregateOrders(orders);

  // Brands attribute item-line sales only, so the panel sums to items revenue.
  const total = aggregate.itemsRevenueMinor;
  const brands = [...aggregate.byBrand.values()]
    .map((brand) => ({
      brandId: brand.brandId,
      brandName: brand.brandName,
      orders: brand.orderIds.size,
      revenueMinor: brand.revenueMinor,
      percentOfTotal:
        total > 0 ? Math.round((brand.revenueMinor / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.revenueMinor - a.revenueMinor);

  return {
    currencyCode: marketDefaults[market].currency,
    totalRevenueMinor: total,
    brands,
  };
}

type FeedbackOverviewRow = {
  menuItemId: string;
  itemName: string;
  brandName: string | null;
  ratingSum: number;
  reviewCount: number;
  topSnippet: string | null;
};

export async function getAdminReportItemFeedback(
  authorization: AuthorizationContext,
  _market: Market,
  query: AdminReportSalesQuery,
): Promise<AdminReportItemFeedbackOverviewDto> {
  const window = await resolveReportWindow(authorization, query);

  const rows = await prisma.customerFeedbackItem.findMany({
    where: {
      menuItemId: { not: null },
      createdAt: { gte: window.start, lt: window.end },
      feedback: { outletId: window.outletId, status: { not: "hidden" } },
    },
    select: {
      menuItemId: true,
      rating: true,
      reviewText: true,
      menuItem: {
        select: { name: true, brand: { select: { name: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const byItem = new Map<string, FeedbackOverviewRow>();
  for (const row of rows) {
    if (!row.menuItemId || !row.menuItem) continue;

    let entry = byItem.get(row.menuItemId);
    if (!entry) {
      entry = {
        menuItemId: row.menuItemId,
        itemName: row.menuItem.name,
        brandName: row.menuItem.brand?.name ?? null,
        ratingSum: 0,
        reviewCount: 0,
        topSnippet: null,
      };
      byItem.set(row.menuItemId, entry);
    }
    entry.ratingSum += row.rating;
    entry.reviewCount += 1;
    // Rows arrive newest-first, so the first non-empty review wins the snippet.
    if (!entry.topSnippet && row.reviewText) {
      entry.topSnippet = row.reviewText;
    }
  }

  const items = [...byItem.values()]
    .map((entry) => ({
      menuItemId: entry.menuItemId,
      itemName: entry.itemName,
      brandName: entry.brandName,
      averageRating:
        entry.reviewCount > 0
          ? Math.round((entry.ratingSum / entry.reviewCount) * 10) / 10
          : null,
      reviewCount: entry.reviewCount,
      topSnippet: entry.topSnippet,
    }))
    .sort((a, b) => b.reviewCount - a.reviewCount);

  return { items };
}

function csvCell(value: string | number | null | undefined): string {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export async function exportAdminReportCsv(
  authorization: AuthorizationContext,
  market: Market,
  query: AdminReportSalesQuery,
): Promise<string> {
  // The CSV mirrors the Top Sold Items table — the richest tabular surface on
  // the report — sorted by revenue to match the screen's default view.
  const topItems = await getAdminReportTopItems(authorization, market, {
    ...query,
    sort: "revenue",
  });

  const header = [
    "Item",
    "Brand",
    "Orders",
    "Quantity",
    "Currency",
    "Revenue (minor)",
    "Avg Rating",
  ];

  const lines = topItems.items.map((item) =>
    [
      item.itemName,
      item.brandName,
      item.orders,
      item.quantity,
      topItems.currencyCode,
      item.revenueMinor,
      item.averageRating ?? "",
    ]
      .map(csvCell)
      .join(","),
  );

  return [header.map(csvCell).join(","), ...lines].join("\n");
}
