import { z } from "zod";

/**
 * Super Admin Platform Analytics (SA-04) + Store-wise Analysis (SA-05) contracts
 * — FR-144–159.
 *
 * The Super Admin portal is COUNTRY-SCOPED: each market (UK, IN) runs as a fully
 * separate stack with its own database, so a running instance only ever sees one
 * country's data — the market resolved from the request context. There is no
 * cross-market aggregation and no "All Markets" view. Every figure here is
 * single-market and single-currency (`marketDefaults[market].currency`), and the
 * SRS's "Revenue UK / Revenue India" pair collapses to a single revenue figure
 * per deployment. All data is cross-OUTLET (one country has many outlets) but
 * never cross-market.
 */

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD date.");

// Date-range presets (FR-144). `custom` requires explicit `from`/`to` bounds.
export const superAdminAnalyticsRangeSchema = z.enum([
  "7d",
  "30d",
  "3m",
  "custom",
]);

const rangeShape = {
  range: superAdminAnalyticsRangeSchema.default("30d"),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
};

function customBoundsCheck(
  value: { range: string; from?: string; to?: string },
  ctx: z.RefinementCtx,
) {
  if (value.range === "custom" && (!value.from || !value.to)) {
    ctx.addIssue({
      code: "custom",
      message: "A custom range requires both `from` and `to` dates.",
      path: ["from"],
    });
  }
}

export const SuperAdminAnalyticsQuerySchema = z
  .object(rangeShape)
  .superRefine(customBoundsCheck);

export const SuperAdminAnalyticsExportQuerySchema = z
  .object(rangeShape)
  .superRefine(customBoundsCheck);

export const superAdminAnalyticsStoreParamsSchema = z.object({
  outletId: z.uuid(),
});

// Resolved window echoed back so the UI can label the report ("12 Jun – 21 Jun").
// `from`/`to` are the inclusive calendar-day bounds in the market timezone.
export const SuperAdminAnalyticsResolvedRangeDtoSchema = z.object({
  range: superAdminAnalyticsRangeSchema,
  from: z.string(),
  to: z.string(),
});

// Outlet lifecycle badge (FR-150): Active / Launching / Pilot.
export const superAdminAnalyticsStoreStatusSchema = z.enum([
  "active",
  "launching",
  "pilot",
]);

/* ---------------------------------------------------------------- Platform */

export const SuperAdminAnalyticsKpisDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: SuperAdminAnalyticsResolvedRangeDtoSchema,
  // Total revenue across all outlets in this country (single currency) (FR-145):
  // the full order total = itemsRevenueMinor + additionalChargesMinor.
  revenueMinor: z.number().int(),
  // Sales attributable to menu items (sum of order-item line totals).
  itemsRevenueMinor: z.number().int().nonnegative(),
  // Everything else folded into the order total — delivery, tax, fees, donations,
  // net of discounts and gift-card redemptions. Can be negative if discounts win.
  additionalChargesMinor: z.number().int(),
  totalOrders: z.number().int().nonnegative(),
  // Distinct signed-in customers with an order in the window.
  activeCustomers: z.number().int().nonnegative(),
  // Net Promoter Score derived from feedback ratings; null when no reviews.
  nps: z.number().nullable(),
  // Number of reviews the NPS figure is based on.
  npsResponses: z.number().int().nonnegative(),
  averageRating: z.number().nullable(),
});

export const SuperAdminAnalyticsRevenueByRestaurantRowDtoSchema = z.object({
  outletId: z.uuid(),
  name: z.string(),
  location: z.string().nullable(),
  orders: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  // Share of the window's total revenue, 0–100, one decimal place.
  percentOfTotal: z.number().nonnegative(),
});

export const SuperAdminAnalyticsRevenueByRestaurantDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: SuperAdminAnalyticsResolvedRangeDtoSchema,
  totalRevenueMinor: z.number().int().nonnegative(),
  restaurants: z.array(SuperAdminAnalyticsRevenueByRestaurantRowDtoSchema),
});

// "Kitchen" in the SRS maps to a brand — each brand is a kitchen line (FR-147).
export const SuperAdminAnalyticsOrdersByKitchenRowDtoSchema = z.object({
  brandId: z.uuid(),
  brandName: z.string(),
  orders: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  // Share of the window's total brand orders, 0–100, one decimal place.
  percentOfTotal: z.number().nonnegative(),
});

export const SuperAdminAnalyticsOrdersByKitchenDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: SuperAdminAnalyticsResolvedRangeDtoSchema,
  totalOrders: z.number().int().nonnegative(),
  kitchens: z.array(SuperAdminAnalyticsOrdersByKitchenRowDtoSchema),
});

export const SuperAdminAnalyticsBrandPerformanceRowDtoSchema = z.object({
  brandId: z.uuid(),
  brandName: z.string(),
  orders: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  avgOrderMinor: z.number().int().nonnegative(),
  topOutlet: z
    .object({ outletId: z.uuid(), name: z.string() })
    .nullable(),
  rating: z.number().nullable(),
  // Revenue change vs the immediately preceding window of equal length, as a
  // percentage; null when there was no prior-period revenue to compare against.
  revenueDeltaPct: z.number().nullable(),
});

export const SuperAdminAnalyticsBrandPerformanceDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: SuperAdminAnalyticsResolvedRangeDtoSchema,
  brands: z.array(SuperAdminAnalyticsBrandPerformanceRowDtoSchema),
});

// Per-store preview card (FR-149) and the Store-wise directory card (FR-150)
// share this shape — orders/revenue/rating scoped to the requested window.
export const SuperAdminAnalyticsStoreCardDtoSchema = z.object({
  outletId: z.uuid(),
  name: z.string(),
  location: z.string().nullable(),
  status: superAdminAnalyticsStoreStatusSchema,
  currencyCode: z.string(),
  orders: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  rating: z.number().nullable(),
  reviewCount: z.number().int().nonnegative(),
});

export const SuperAdminAnalyticsStoreCardsDtoSchema = z.object({
  resolvedRange: SuperAdminAnalyticsResolvedRangeDtoSchema,
  stores: z.array(SuperAdminAnalyticsStoreCardDtoSchema),
});

/* ------------------------------------------------------ Store-wise detail */

export const SuperAdminAnalyticsStoreKpisDtoSchema = z.object({
  // Full order total = itemsRevenueMinor + additionalChargesMinor.
  revenueMinor: z.number().int(),
  // Sales attributable to menu items (sum of order-item line totals).
  itemsRevenueMinor: z.number().int().nonnegative(),
  // Delivery, tax, fees, donations, net of discounts and gift cards. Can be
  // negative if discounts outweigh charges.
  additionalChargesMinor: z.number().int(),
  totalOrders: z.number().int().nonnegative(),
  avgOrderMinor: z.number().int().nonnegative(),
  rating: z.number().nullable(),
  reviewCount: z.number().int().nonnegative(),
  // Customers whose first-ever order in this country falls inside the window.
  newCustomers: z.number().int().nonnegative(),
  // Customers ordering in the window who had ordered before it began.
  repeatCustomers: z.number().int().nonnegative(),
  nps: z.number().nullable(),
});

export const SuperAdminAnalyticsKitchenRevenueRowDtoSchema = z.object({
  brandId: z.uuid(),
  brandName: z.string(),
  orders: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  percentOfTotal: z.number().nonnegative(),
});

// Mutually-exclusive fulfilment buckets (FR-153): an order with a pre-order is
// counted as Pre-Order; otherwise by its fulfillment type.
export const superAdminAnalyticsFulfilmentTypeSchema = z.enum([
  "dine_in",
  "takeaway",
  "delivery",
  "pre_order",
]);

export const SuperAdminAnalyticsFulfilmentRowDtoSchema = z.object({
  type: superAdminAnalyticsFulfilmentTypeSchema,
  label: z.string(),
  orders: z.number().int().nonnegative(),
  percentOfTotal: z.number().nonnegative(),
});

export const SuperAdminAnalyticsRatingBucketDtoSchema = z.object({
  // Star rating, 1–5.
  rating: z.number().int(),
  count: z.number().int().nonnegative(),
});

export const SuperAdminAnalyticsTopItemDtoSchema = z.object({
  menuItemId: z.uuid().nullable(),
  itemName: z.string(),
  brandName: z.string(),
  orders: z.number().int().nonnegative(),
  quantity: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  averageRating: z.number().nullable(),
});

export const SuperAdminAnalyticsKitchenRatingRowDtoSchema = z.object({
  brandId: z.uuid(),
  brandName: z.string(),
  averageRating: z.number().nullable(),
  reviewCount: z.number().int().nonnegative(),
  // Change in average rating vs the prior window of equal length; null when
  // either window has no reviews to compare.
  deltaVsLastPeriod: z.number().nullable(),
});

export const SuperAdminAnalyticsTrendPointDtoSchema = z.object({
  month: z.string(),
  label: z.string(),
  amountMinor: z.number().int().nonnegative(),
  orders: z.number().int().nonnegative(),
  isCurrent: z.boolean(),
});

export const SuperAdminAnalyticsStoreDetailDtoSchema = z.object({
  outlet: z.object({
    id: z.uuid(),
    name: z.string(),
    location: z.string().nullable(),
    status: superAdminAnalyticsStoreStatusSchema,
    currencyCode: z.string(),
  }),
  resolvedRange: SuperAdminAnalyticsResolvedRangeDtoSchema,
  kpis: SuperAdminAnalyticsStoreKpisDtoSchema,
  kitchenRevenue: z.array(SuperAdminAnalyticsKitchenRevenueRowDtoSchema),
  fulfilmentMix: z.array(SuperAdminAnalyticsFulfilmentRowDtoSchema),
  ratingHistogram: z.array(SuperAdminAnalyticsRatingBucketDtoSchema),
  topItems: z.array(SuperAdminAnalyticsTopItemDtoSchema),
  kitchenRatings: z.array(SuperAdminAnalyticsKitchenRatingRowDtoSchema),
  // 6-month revenue trend, oldest → current month (current flagged).
  trend: z.array(SuperAdminAnalyticsTrendPointDtoSchema),
});

export type SuperAdminAnalyticsRange = z.infer<
  typeof superAdminAnalyticsRangeSchema
>;
export type SuperAdminAnalyticsQuery = z.infer<
  typeof SuperAdminAnalyticsQuerySchema
>;
export type SuperAdminAnalyticsExportQuery = z.infer<
  typeof SuperAdminAnalyticsExportQuerySchema
>;
export type SuperAdminAnalyticsStoreParams = z.infer<
  typeof superAdminAnalyticsStoreParamsSchema
>;
export type SuperAdminAnalyticsResolvedRangeDto = z.infer<
  typeof SuperAdminAnalyticsResolvedRangeDtoSchema
>;
export type SuperAdminAnalyticsStoreStatus = z.infer<
  typeof superAdminAnalyticsStoreStatusSchema
>;
export type SuperAdminAnalyticsKpisDto = z.infer<
  typeof SuperAdminAnalyticsKpisDtoSchema
>;
export type SuperAdminAnalyticsRevenueByRestaurantRowDto = z.infer<
  typeof SuperAdminAnalyticsRevenueByRestaurantRowDtoSchema
>;
export type SuperAdminAnalyticsRevenueByRestaurantDto = z.infer<
  typeof SuperAdminAnalyticsRevenueByRestaurantDtoSchema
>;
export type SuperAdminAnalyticsOrdersByKitchenRowDto = z.infer<
  typeof SuperAdminAnalyticsOrdersByKitchenRowDtoSchema
>;
export type SuperAdminAnalyticsOrdersByKitchenDto = z.infer<
  typeof SuperAdminAnalyticsOrdersByKitchenDtoSchema
>;
export type SuperAdminAnalyticsBrandPerformanceRowDto = z.infer<
  typeof SuperAdminAnalyticsBrandPerformanceRowDtoSchema
>;
export type SuperAdminAnalyticsBrandPerformanceDto = z.infer<
  typeof SuperAdminAnalyticsBrandPerformanceDtoSchema
>;
export type SuperAdminAnalyticsStoreCardDto = z.infer<
  typeof SuperAdminAnalyticsStoreCardDtoSchema
>;
export type SuperAdminAnalyticsStoreCardsDto = z.infer<
  typeof SuperAdminAnalyticsStoreCardsDtoSchema
>;
export type SuperAdminAnalyticsStoreKpisDto = z.infer<
  typeof SuperAdminAnalyticsStoreKpisDtoSchema
>;
export type SuperAdminAnalyticsKitchenRevenueRowDto = z.infer<
  typeof SuperAdminAnalyticsKitchenRevenueRowDtoSchema
>;
export type SuperAdminAnalyticsFulfilmentType = z.infer<
  typeof superAdminAnalyticsFulfilmentTypeSchema
>;
export type SuperAdminAnalyticsFulfilmentRowDto = z.infer<
  typeof SuperAdminAnalyticsFulfilmentRowDtoSchema
>;
export type SuperAdminAnalyticsRatingBucketDto = z.infer<
  typeof SuperAdminAnalyticsRatingBucketDtoSchema
>;
export type SuperAdminAnalyticsTopItemDto = z.infer<
  typeof SuperAdminAnalyticsTopItemDtoSchema
>;
export type SuperAdminAnalyticsKitchenRatingRowDto = z.infer<
  typeof SuperAdminAnalyticsKitchenRatingRowDtoSchema
>;
export type SuperAdminAnalyticsTrendPointDto = z.infer<
  typeof SuperAdminAnalyticsTrendPointDtoSchema
>;
export type SuperAdminAnalyticsStoreDetailDto = z.infer<
  typeof SuperAdminAnalyticsStoreDetailDtoSchema
>;
