import { z } from "zod";

import { kitchenStatusSchema } from "./catalog";

/**
 * Admin Dashboard (A-01) contracts — FR-82–85. The summary feeds the four KPI
 * cards; kitchen-activity feeds the per-brand operational table. Both are
 * outlet-scoped to the caller's assigned outlet by the API.
 */

export const dashboardTrendDirectionSchema = z.enum(["up", "down", "flat"]);

const dashboardTrendSchema = z.object({
  // Signed percentage change in order volume vs. the same window yesterday.
  // `null` when yesterday had no orders to compare against.
  direction: dashboardTrendDirectionSchema,
  percent: z.number().nullable(),
});

export const AdminDashboardSummaryDtoSchema = z.object({
  liveOrders: z.object({
    count: z.number().int().nonnegative(),
    trend: dashboardTrendSchema,
  }),
  // Full order total taken today: todaysItemsRevenueMinor + todaysAdditionalChargesMinor.
  todaysRevenueMinor: z.number().int().nonnegative(),
  // Item-line sales portion of today's revenue.
  todaysItemsRevenueMinor: z.number().int().nonnegative(),
  // Delivery, tax, fees, donations, net of discounts/gift-cards. Can be negative.
  todaysAdditionalChargesMinor: z.number().int(),
  activeStaff: z.object({
    current: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
  }),
  feedbackPending: z.number().int().nonnegative(),
  currencyCode: z.string(),
});

export const AdminDashboardKitchenActivityRowDtoSchema = z.object({
  kitchenId: z.uuid(),
  brandId: z.uuid(),
  kitchenName: z.string(),
  brandName: z.string(),
  status: kitchenStatusSchema,
  orders: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
  // Average prep time in minutes for today's orders touching this kitchen,
  // derived from order status timestamps. `null` when no order has reached
  // ready today (nothing to measure yet).
  avgPrepTimeMinutes: z.number().nonnegative().nullable(),
  staffCount: z.number().int().nonnegative(),
});

export const AdminDashboardKitchenActivityDtoSchema = z.object({
  currencyCode: z.string(),
  kitchens: z.array(AdminDashboardKitchenActivityRowDtoSchema),
});

export type DashboardTrendDirection = z.infer<
  typeof dashboardTrendDirectionSchema
>;
export type AdminDashboardSummaryDto = z.infer<
  typeof AdminDashboardSummaryDtoSchema
>;
export type AdminDashboardKitchenActivityRowDto = z.infer<
  typeof AdminDashboardKitchenActivityRowDtoSchema
>;
export type AdminDashboardKitchenActivityDto = z.infer<
  typeof AdminDashboardKitchenActivityDtoSchema
>;
