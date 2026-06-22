import { Router, type Router as ExpressRouter } from "express";

import {
  SuperAdminAnalyticsExportQuerySchema,
  SuperAdminAnalyticsQuerySchema,
  superAdminAnalyticsStoreParamsSchema,
} from "@repo/shared";

import { validate } from "@/middleware/validate.js";
import {
  exportSuperAdminAnalyticsStoreController,
  getSuperAdminAnalyticsBrandPerformanceController,
  getSuperAdminAnalyticsKpisController,
  getSuperAdminAnalyticsOrdersByKitchenController,
  getSuperAdminAnalyticsRevenueByRestaurantController,
  getSuperAdminAnalyticsStoreCardsController,
  getSuperAdminAnalyticsStoreDetailController,
} from "@/modules/superadmin/analytics/analytics.controller.js";

// All routes are country-scoped: the market is resolved from the request
// context by the controllers, so no market query param exists. Date filters
// are 7d / 30d / 3m / custom (FR-144).
export const superAdminAnalyticsRouter: ExpressRouter = Router();

/**
 * @openapi
 * /superadmin/analytics/kpis:
 *   get:
 *     tags: [Superadmin]
 *     summary: Platform analytics KPIs — revenue, orders, active customers, NPS
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Single-market, single-currency analytics KPIs for the date range.
 */
superAdminAnalyticsRouter.get(
  "/kpis",
  validate({ query: SuperAdminAnalyticsQuerySchema }),
  getSuperAdminAnalyticsKpisController,
);

/**
 * @openapi
 * /superadmin/analytics/revenue-by-restaurant:
 *   get:
 *     tags: [Superadmin]
 *     summary: Revenue across active outlets for the date range
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Per-outlet revenue and order counts with share-of-total.
 */
superAdminAnalyticsRouter.get(
  "/revenue-by-restaurant",
  validate({ query: SuperAdminAnalyticsQuerySchema }),
  getSuperAdminAnalyticsRevenueByRestaurantController,
);

/**
 * @openapi
 * /superadmin/analytics/orders-by-kitchen:
 *   get:
 *     tags: [Superadmin]
 *     summary: Brands (kitchens) ranked by orders for the date range
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Per-brand order counts and revenue with share-of-total.
 */
superAdminAnalyticsRouter.get(
  "/orders-by-kitchen",
  validate({ query: SuperAdminAnalyticsQuerySchema }),
  getSuperAdminAnalyticsOrdersByKitchenController,
);

/**
 * @openapi
 * /superadmin/analytics/brand-performance:
 *   get:
 *     tags: [Superadmin]
 *     summary: Brand performance table with vs-prior-period delta
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Brand, orders, revenue, avg order, top outlet, rating, and delta.
 */
superAdminAnalyticsRouter.get(
  "/brand-performance",
  validate({ query: SuperAdminAnalyticsQuerySchema }),
  getSuperAdminAnalyticsBrandPerformanceController,
);

/**
 * @openapi
 * /superadmin/analytics/store-cards:
 *   get:
 *     tags: [Superadmin]
 *     summary: Per-store preview cards for the date range
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Outlet cards with orders, revenue, rating, and status badge.
 */
superAdminAnalyticsRouter.get(
  "/store-cards",
  validate({ query: SuperAdminAnalyticsQuerySchema }),
  getSuperAdminAnalyticsStoreCardsController,
);

/**
 * @openapi
 * /superadmin/analytics/stores:
 *   get:
 *     tags: [Superadmin]
 *     summary: Store-wise directory cards for the date range
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Outlet directory cards (same shape as store-cards).
 */
superAdminAnalyticsRouter.get(
  "/stores",
  validate({ query: SuperAdminAnalyticsQuerySchema }),
  getSuperAdminAnalyticsStoreCardsController,
);

/**
 * @openapi
 * /superadmin/analytics/stores/{outletId}/export:
 *   get:
 *     tags: [Superadmin]
 *     summary: Export a store's top sold items as CSV
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: CSV export of the store's top sold items.
 */
superAdminAnalyticsRouter.get(
  "/stores/:outletId/export",
  validate({
    params: superAdminAnalyticsStoreParamsSchema,
    query: SuperAdminAnalyticsExportQuerySchema,
  }),
  exportSuperAdminAnalyticsStoreController,
);

/**
 * @openapi
 * /superadmin/analytics/stores/{outletId}:
 *   get:
 *     tags: [Superadmin]
 *     summary: Store-wise drill-down for one outlet
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: KPIs, kitchen revenue, fulfilment mix, satisfaction, top items, trend.
 */
superAdminAnalyticsRouter.get(
  "/stores/:outletId",
  validate({
    params: superAdminAnalyticsStoreParamsSchema,
    query: SuperAdminAnalyticsQuerySchema,
  }),
  getSuperAdminAnalyticsStoreDetailController,
);
