import { z } from "zod";

/**
 * Admin Sales Report (A-09 / A-11) contracts — FR-125–130. The summary feeds the
 * KPI row; top-items feeds the sortable/filterable Top Sold Items table; by-brand
 * feeds the Revenue-by-Brand panel; item-feedback feeds the Item Feedback Overview
 * (whose rows open the Phase 3 Item Feedback Detail modal). Every endpoint accepts
 * the same Today / This Week / This Month / Custom date-range filter and is
 * outlet-scoped to the caller's assigned outlet by the API.
 *
 * Headline revenue is the full order total (items + delivery, tax, and other
 * charges) since all of it is money the outlet takes. The summary breaks that
 * total into its item-sales and additional-charges parts so the figure is clear.
 * Per-brand and per-item revenue are attributed at the order-item line level
 * (sum of `OrderItem.lineTotalMinor`) — charges aren't brand-attributable — so the
 * brand breakdown sums to the *items* revenue, not the grand total.
 */

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD date.");

// Date-range presets (FR-129). `custom` requires explicit `from`/`to` bounds.
export const adminReportRangeSchema = z.enum([
  "today",
  "week",
  "month",
  "custom",
]);

export const adminReportTopItemsSortSchema = z.enum([
  "revenue",
  "orders",
  "rating",
]);

const reportRangeShape = {
  range: adminReportRangeSchema.default("today"),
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

export const AdminReportSalesQuerySchema = z
  .object(reportRangeShape)
  .superRefine(customBoundsCheck);

export const AdminReportTopItemsQuerySchema = z
  .object({
    ...reportRangeShape,
    sort: adminReportTopItemsSortSchema.default("revenue"),
    brandId: z.uuid().optional(),
  })
  .superRefine(customBoundsCheck);

export const AdminReportExportQuerySchema = z
  .object(reportRangeShape)
  .superRefine(customBoundsCheck);

// Resolved window echoed back so the UI can label the report ("12 Jun – 21 Jun").
// `from`/`to` are the inclusive calendar-day bounds, in the outlet timezone.
export const AdminReportResolvedRangeDtoSchema = z.object({
  range: adminReportRangeSchema,
  from: z.string(),
  to: z.string(),
});

export const AdminReportTopBrandDtoSchema = z.object({
  brandId: z.uuid(),
  brandName: z.string(),
  revenueMinor: z.number().int().nonnegative(),
});

export const AdminReportSummaryDtoSchema = z.object({
  currencyCode: z.string(),
  resolvedRange: AdminReportResolvedRangeDtoSchema,
  // Full order total across the window: itemsRevenueMinor + additionalChargesMinor.
  totalRevenueMinor: z.number().int().nonnegative(),
  // Sales attributable to menu items (sum of order subtotals).
  itemsRevenueMinor: z.number().int().nonnegative(),
  // Everything else folded into the order total — delivery, tax, fees, donations,
  // net of discounts and gift-card redemptions. Can be negative if discounts win.
  additionalChargesMinor: z.number().int(),
  totalOrders: z.number().int().nonnegative(),
  avgOrderValueMinor: z.number().int().nonnegative(),
  topBrand: AdminReportTopBrandDtoSchema.nullable(),
});

export const AdminReportTopItemDtoSchema = z.object({
  // Null when the order line predates the menu item or it was since deleted; such
  // rows aggregate by name and are not clickable through to the feedback modal.
  menuItemId: z.uuid().nullable(),
  itemName: z.string(),
  brandId: z.uuid(),
  brandName: z.string(),
  orders: z.number().int().nonnegative(),
  quantity: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  averageRating: z.number().nullable(),
});

export const AdminReportTopItemsDtoSchema = z.object({
  currencyCode: z.string(),
  sort: adminReportTopItemsSortSchema,
  items: z.array(AdminReportTopItemDtoSchema),
});

export const AdminReportBrandRevenueDtoSchema = z.object({
  brandId: z.uuid(),
  brandName: z.string(),
  orders: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  // Share of the window's total revenue, 0–100, rounded to one decimal place.
  percentOfTotal: z.number().nonnegative(),
});

export const AdminReportByBrandDtoSchema = z.object({
  currencyCode: z.string(),
  // Items revenue the brands sum to — excludes non-attributable charges, so this
  // matches the summary's itemsRevenueMinor, not its totalRevenueMinor.
  totalRevenueMinor: z.number().int().nonnegative(),
  brands: z.array(AdminReportBrandRevenueDtoSchema),
});

export const AdminReportItemFeedbackDtoSchema = z.object({
  menuItemId: z.uuid(),
  itemName: z.string(),
  brandName: z.string().nullable(),
  averageRating: z.number().nullable(),
  reviewCount: z.number().int().nonnegative(),
  topSnippet: z.string().nullable(),
});

export const AdminReportItemFeedbackOverviewDtoSchema = z.object({
  items: z.array(AdminReportItemFeedbackDtoSchema),
});

export type AdminReportRange = z.infer<typeof adminReportRangeSchema>;
export type AdminReportTopItemsSort = z.infer<
  typeof adminReportTopItemsSortSchema
>;
export type AdminReportSalesQuery = z.infer<typeof AdminReportSalesQuerySchema>;
export type AdminReportTopItemsQuery = z.infer<
  typeof AdminReportTopItemsQuerySchema
>;
export type AdminReportExportQuery = z.infer<
  typeof AdminReportExportQuerySchema
>;
export type AdminReportResolvedRangeDto = z.infer<
  typeof AdminReportResolvedRangeDtoSchema
>;
export type AdminReportTopBrandDto = z.infer<
  typeof AdminReportTopBrandDtoSchema
>;
export type AdminReportSummaryDto = z.infer<typeof AdminReportSummaryDtoSchema>;
export type AdminReportTopItemDto = z.infer<typeof AdminReportTopItemDtoSchema>;
export type AdminReportTopItemsDto = z.infer<
  typeof AdminReportTopItemsDtoSchema
>;
export type AdminReportBrandRevenueDto = z.infer<
  typeof AdminReportBrandRevenueDtoSchema
>;
export type AdminReportByBrandDto = z.infer<typeof AdminReportByBrandDtoSchema>;
export type AdminReportItemFeedbackDto = z.infer<
  typeof AdminReportItemFeedbackDtoSchema
>;
export type AdminReportItemFeedbackOverviewDto = z.infer<
  typeof AdminReportItemFeedbackOverviewDtoSchema
>;
