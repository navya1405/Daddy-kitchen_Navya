import { z } from "zod";

/**
 * Super Admin Owner Dashboard (SA-01) contracts — FR-131–134.
 *
 * The Super Admin portal is COUNTRY-SCOPED: each market (UK, IN) runs as a
 * fully separate stack with its own database, so a running instance only ever
 * sees one country's data — the market resolved from the request context. There
 * is no cross-market aggregation and no "All Markets" view. Every figure here is
 * single-market and single-currency (`marketDefaults[market].currency`). All
 * data is cross-OUTLET (one country has many outlets) but never cross-market.
 */

export const SuperAdminDashboardKpisDtoSchema = z.object({
  currencyCode: z.string(),
  // Total Revenue this month, across all outlets in this country (FR-131).
  revenueMinor: z.number().int(),
  totalOrders: z.number().int().nonnegative(),
  // Count of active restaurants in this country.
  activeRestaurants: z.number().int().nonnegative(),
  // Distinct signed-in customers with an order in the last 30 days.
  activeUsers: z.number().int().nonnegative(),
  // Country-wide average customer feedback rating; null when no reviews exist.
  averageRating: z.number().nullable(),
  reviewCount: z.number().int().nonnegative(),
});

export const superAdminDashboardOutletStatusSchema = z.enum([
  "live",
  "offline",
]);

export const SuperAdminTopLocationDtoSchema = z.object({
  outletId: z.uuid(),
  name: z.string(),
  location: z.string().nullable(),
  currencyCode: z.string(),
  orders: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  rating: z.number().nullable(),
  status: superAdminDashboardOutletStatusSchema,
});

export const SuperAdminTopLocationsDtoSchema = z.object({
  locations: z.array(SuperAdminTopLocationDtoSchema),
});

export const superAdminAlertSeveritySchema = z.enum([
  "red",
  "amber",
  "blue",
  "green",
]);

export const SuperAdminAlertDtoSchema = z.object({
  id: z.string(),
  type: z.string(),
  severity: superAdminAlertSeveritySchema,
  title: z.string(),
  description: z.string(),
  outletId: z.uuid().nullable(),
  timestamp: z.string(),
});

export const SuperAdminDashboardAlertsDtoSchema = z.object({
  alerts: z.array(SuperAdminAlertDtoSchema),
  // FR-133 alert categories that have no real data source yet (Phase-2 stubs).
  unavailableTypes: z.array(z.string()),
});

export const SuperAdminRevenueTrendPointDtoSchema = z.object({
  // Calendar month, "YYYY-MM".
  month: z.string(),
  // Short month label, e.g. "Mar".
  label: z.string(),
  amountMinor: z.number().int().nonnegative(),
  orders: z.number().int().nonnegative(),
  isCurrent: z.boolean(),
});

export const SuperAdminRevenueTrendDtoSchema = z.object({
  currencyCode: z.string(),
  // 6 points, oldest → current month (FR-134).
  points: z.array(SuperAdminRevenueTrendPointDtoSchema),
});

export type SuperAdminDashboardKpisDto = z.infer<
  typeof SuperAdminDashboardKpisDtoSchema
>;
export type SuperAdminDashboardOutletStatus = z.infer<
  typeof superAdminDashboardOutletStatusSchema
>;
export type SuperAdminTopLocationDto = z.infer<
  typeof SuperAdminTopLocationDtoSchema
>;
export type SuperAdminTopLocationsDto = z.infer<
  typeof SuperAdminTopLocationsDtoSchema
>;
export type SuperAdminAlertSeverity = z.infer<
  typeof superAdminAlertSeveritySchema
>;
export type SuperAdminAlertDto = z.infer<typeof SuperAdminAlertDtoSchema>;
export type SuperAdminDashboardAlertsDto = z.infer<
  typeof SuperAdminDashboardAlertsDtoSchema
>;
export type SuperAdminRevenueTrendPointDto = z.infer<
  typeof SuperAdminRevenueTrendPointDtoSchema
>;
export type SuperAdminRevenueTrendDto = z.infer<
  typeof SuperAdminRevenueTrendDtoSchema
>;
