import { z } from "zod";

/**
 * Super Admin Sales Report (SA-08) contracts — FR-173–181.
 *
 * The Super Admin portal is COUNTRY-SCOPED: each market (UK, IN) runs as a fully
 * separate stack with its own database, so a running instance only ever sees one
 * country's data — the market resolved from the request context. The sales report
 * is cross-OUTLET (one country has many outlets) but never cross-market: the
 * SRS's "UK + India separate and combined" cards are impossible single-market, so
 * there is NO by-market endpoint and NO market filter (FR-175 / FR-180). Every
 * figure is single-market and single-currency (`marketDefaults[market].currency`).
 */

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD date.");

// Date-range presets (FR-180). `custom` requires explicit `from`/`to` bounds.
// `week`/`month` are calendar-aligned (start of the current ISO week / month);
// `3m` covers the current and prior two calendar months. All bounds end "today".
export const superAdminSalesReportRangeSchema = z.enum([
  "week",
  "month",
  "3m",
  "custom",
]);

const rangeShape = {
  range: superAdminSalesReportRangeSchema.default("month"),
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

export const SuperAdminSalesReportQuerySchema = z
  .object(rangeShape)
  .superRefine(customBoundsCheck);

export const SuperAdminSalesReportExportQuerySchema = z
  .object(rangeShape)
  .superRefine(customBoundsCheck);

// Resolved window echoed back so the UI can label the report ("1 Jun – 21 Jun").
export const SuperAdminSalesReportResolvedRangeDtoSchema = z.object({
  range: superAdminSalesReportRangeSchema,
  from: z.string(),
  to: z.string(),
});

/* --------------------------------------------------------------------- KPIs */

// Headline commercial KPIs (FR-173): the SRS's "UK + IN separate and combined"
// collapses to one country's single-currency figures per deployment.
export const SuperAdminSalesReportKpisDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: SuperAdminSalesReportResolvedRangeDtoSchema,
  // Total order revenue across all outlets in this country (single currency).
  revenueMinor: z.number().int(),
  totalOrders: z.number().int().nonnegative(),
  // Average order value = revenue / orders, 0 when there are no orders.
  avgOrderMinor: z.number().int().nonnegative(),
  // Face value of gift cards purchased in the window (the cash they brought in),
  // distinct from order revenue.
  giftCardRevenueMinor: z.number().int().nonnegative(),
  // Net Promoter Score derived from feedback ratings; null when no reviews.
  nps: z.number().nullable(),
  npsResponses: z.number().int().nonnegative(),
  averageRating: z.number().nullable(),
});

/* ----------------------------------------------------------------- By brand */

export const SuperAdminSalesReportBrandRowDtoSchema = z.object({
  brandId: z.uuid(),
  brandName: z.string(),
  orders: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  avgOrderMinor: z.number().int().nonnegative(),
  // Share of the window's total brand revenue, 0–100, one decimal place.
  percentOfTotal: z.number().nonnegative(),
});

export const SuperAdminSalesReportByBrandDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: SuperAdminSalesReportResolvedRangeDtoSchema,
  totalRevenueMinor: z.number().int().nonnegative(),
  brands: z.array(SuperAdminSalesReportBrandRowDtoSchema),
});

/* --------------------------------------------------------------- Top items */

export const SuperAdminSalesReportTopItemDtoSchema = z.object({
  // 1-based rank by revenue within the window.
  rank: z.number().int().positive(),
  menuItemId: z.uuid().nullable(),
  itemName: z.string(),
  brandName: z.string(),
  outletId: z.uuid(),
  outletName: z.string(),
  orders: z.number().int().nonnegative(),
  quantity: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  averageRating: z.number().nullable(),
});

export const SuperAdminSalesReportTopItemsDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: SuperAdminSalesReportResolvedRangeDtoSchema,
  items: z.array(SuperAdminSalesReportTopItemDtoSchema),
});

/* -------------------------------------------------------- Store performance */

export const SuperAdminSalesReportStoreRowDtoSchema = z.object({
  outletId: z.uuid(),
  name: z.string(),
  location: z.string().nullable(),
  revenueMinor: z.number().int().nonnegative(),
  orders: z.number().int().nonnegative(),
  rating: z.number().nullable(),
  reviewCount: z.number().int().nonnegative(),
});

export const SuperAdminSalesReportStorePerformanceDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: SuperAdminSalesReportResolvedRangeDtoSchema,
  totalRevenueMinor: z.number().int().nonnegative(),
  stores: z.array(SuperAdminSalesReportStoreRowDtoSchema),
});

/* ------------------------------------------------------- Feedback by brand */

export const SuperAdminSalesReportFeedbackRowDtoSchema = z.object({
  brandId: z.uuid(),
  brandName: z.string(),
  averageRating: z.number().nullable(),
  reviewCount: z.number().int().nonnegative(),
  // Share of reviews rated 4★ or higher, 0–100, one decimal place.
  percentPositive: z.number().nonnegative(),
  // Most recent low-rating (≤2★) review text as a representative complaint;
  // null when the brand has no negative free-text feedback in the window.
  topComplaint: z.string().nullable(),
});

export const SuperAdminSalesReportFeedbackByBrandDtoSchema = z.object({
  resolvedRange: SuperAdminSalesReportResolvedRangeDtoSchema,
  brands: z.array(SuperAdminSalesReportFeedbackRowDtoSchema),
});

/* -------------------------------------------------------- Pre-order summary */

// Payment-mode split (sums to 100%). `both` = pre-orders offering advance and
// pay-later; kept distinct so the breakdown stays exhaustive.
export const superAdminSalesReportPreorderModeSchema = z.enum([
  "advance",
  "pay_later",
  "both",
]);

// Lifecycle split (sums to 100%): reconfirmed → confirmed, cancelled, else
// pending (awaiting reconfirmation).
export const superAdminSalesReportPreorderStatusSchema = z.enum([
  "confirmed",
  "cancelled",
  "pending",
]);

export const SuperAdminSalesReportPreorderModeRowDtoSchema = z.object({
  key: superAdminSalesReportPreorderModeSchema,
  label: z.string(),
  count: z.number().int().nonnegative(),
  percent: z.number().nonnegative(),
});

export const SuperAdminSalesReportPreorderStatusRowDtoSchema = z.object({
  key: superAdminSalesReportPreorderStatusSchema,
  label: z.string(),
  count: z.number().int().nonnegative(),
  percent: z.number().nonnegative(),
});

export const SuperAdminSalesReportPreorderSummaryDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: SuperAdminSalesReportResolvedRangeDtoSchema,
  totalPreOrders: z.number().int().nonnegative(),
  // Order revenue from non-cancelled pre-orders in the window.
  preOrderRevenueMinor: z.number().int().nonnegative(),
  modeBreakdown: z.array(SuperAdminSalesReportPreorderModeRowDtoSchema),
  statusBreakdown: z.array(SuperAdminSalesReportPreorderStatusRowDtoSchema),
});

export type SuperAdminSalesReportRange = z.infer<
  typeof superAdminSalesReportRangeSchema
>;
export type SuperAdminSalesReportQuery = z.infer<
  typeof SuperAdminSalesReportQuerySchema
>;
export type SuperAdminSalesReportExportQuery = z.infer<
  typeof SuperAdminSalesReportExportQuerySchema
>;
export type SuperAdminSalesReportResolvedRangeDto = z.infer<
  typeof SuperAdminSalesReportResolvedRangeDtoSchema
>;
export type SuperAdminSalesReportKpisDto = z.infer<
  typeof SuperAdminSalesReportKpisDtoSchema
>;
export type SuperAdminSalesReportBrandRowDto = z.infer<
  typeof SuperAdminSalesReportBrandRowDtoSchema
>;
export type SuperAdminSalesReportByBrandDto = z.infer<
  typeof SuperAdminSalesReportByBrandDtoSchema
>;
export type SuperAdminSalesReportTopItemDto = z.infer<
  typeof SuperAdminSalesReportTopItemDtoSchema
>;
export type SuperAdminSalesReportTopItemsDto = z.infer<
  typeof SuperAdminSalesReportTopItemsDtoSchema
>;
export type SuperAdminSalesReportStoreRowDto = z.infer<
  typeof SuperAdminSalesReportStoreRowDtoSchema
>;
export type SuperAdminSalesReportStorePerformanceDto = z.infer<
  typeof SuperAdminSalesReportStorePerformanceDtoSchema
>;
export type SuperAdminSalesReportFeedbackRowDto = z.infer<
  typeof SuperAdminSalesReportFeedbackRowDtoSchema
>;
export type SuperAdminSalesReportFeedbackByBrandDto = z.infer<
  typeof SuperAdminSalesReportFeedbackByBrandDtoSchema
>;
export type SuperAdminSalesReportPreorderMode = z.infer<
  typeof superAdminSalesReportPreorderModeSchema
>;
export type SuperAdminSalesReportPreorderStatus = z.infer<
  typeof superAdminSalesReportPreorderStatusSchema
>;
export type SuperAdminSalesReportPreorderModeRowDto = z.infer<
  typeof SuperAdminSalesReportPreorderModeRowDtoSchema
>;
export type SuperAdminSalesReportPreorderStatusRowDto = z.infer<
  typeof SuperAdminSalesReportPreorderStatusRowDtoSchema
>;
export type SuperAdminSalesReportPreorderSummaryDto = z.infer<
  typeof SuperAdminSalesReportPreorderSummaryDtoSchema
>;
