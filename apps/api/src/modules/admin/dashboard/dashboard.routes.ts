import { Router, type Router as ExpressRouter } from "express";

import {
  getAdminDashboardKitchenActivityController,
  getAdminDashboardSummaryController,
} from "@/modules/admin/dashboard/dashboard.controller.js";

export const dashboardRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/dashboard/summary:
 *   get:
 *     tags: [Admin Dashboard]
 *     summary: Outlet KPI snapshot — live orders, today's revenue, staff, pending feedback
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Dashboard summary.
 */
dashboardRouter.get("/summary", getAdminDashboardSummaryController);

/**
 * @openapi
 * /admin/dashboard/kitchen-activity:
 *   get:
 *     tags: [Admin Dashboard]
 *     summary: Per-brand kitchen activity for the outlet (orders, revenue, status, prep time, staff)
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Kitchen activity rows.
 */
dashboardRouter.get(
  "/kitchen-activity",
  getAdminDashboardKitchenActivityController,
);
