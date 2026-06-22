import { Router, type Router as ExpressRouter } from "express";

import {
  getSuperAdminDashboardAlertsController,
  getSuperAdminDashboardKpisController,
  getSuperAdminDashboardRevenueTrendController,
  getSuperAdminDashboardTopLocationsController,
} from "@/modules/superadmin/dashboard/dashboard.controller.js";

// All routes are country-scoped: the market is resolved from the request
// context by the controllers, so no market query param exists.
export const superAdminDashboardRouter: ExpressRouter = Router();

/**
 * @openapi
 * /superadmin/dashboard/kpis:
 *   get:
 *     tags: [Superadmin]
 *     summary: Owner dashboard KPIs (this country, this month)
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Revenue, orders, active restaurants, active users, average rating.
 */
superAdminDashboardRouter.get("/kpis", getSuperAdminDashboardKpisController);

/**
 * @openapi
 * /superadmin/dashboard/top-locations:
 *   get:
 *     tags: [Superadmin]
 *     summary: Active outlets ranked by orders this month
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Outlet leaderboard with orders, revenue, rating, and live/offline status.
 */
superAdminDashboardRouter.get(
  "/top-locations",
  getSuperAdminDashboardTopLocationsController,
);

/**
 * @openapi
 * /superadmin/dashboard/alerts:
 *   get:
 *     tags: [Superadmin]
 *     summary: Colour-coded alerts & actions feed
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Alerts with timestamps plus the alert categories without a data source yet.
 */
superAdminDashboardRouter.get(
  "/alerts",
  getSuperAdminDashboardAlertsController,
);

/**
 * @openapi
 * /superadmin/dashboard/revenue-trend:
 *   get:
 *     tags: [Superadmin]
 *     summary: 6-month revenue trend for this country
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: A 6-point revenue series, current month flagged.
 */
superAdminDashboardRouter.get(
  "/revenue-trend",
  getSuperAdminDashboardRevenueTrendController,
);
