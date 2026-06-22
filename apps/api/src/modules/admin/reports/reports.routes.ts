import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  exportAdminReportController,
  getAdminReportByBrandController,
  getAdminReportItemFeedbackController,
  getAdminReportSummaryController,
  getAdminReportTopItemsController,
} from "@/modules/admin/reports/reports.controller.js";
import {
  AdminReportExportQuerySchema,
  AdminReportSalesQuerySchema,
  AdminReportTopItemsQuerySchema,
} from "@/modules/admin/reports/reports.schemas.js";

export const adminReportsRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/reports/sales/summary:
 *   get:
 *     tags: [Admin Reports]
 *     summary: Sales KPI cards — total revenue, orders, average order value, top brand
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Sales summary for the requested date range.
 */
adminReportsRouter.get(
  "/sales/summary",
  validate({ query: AdminReportSalesQuerySchema }),
  getAdminReportSummaryController,
);

/**
 * @openapi
 * /admin/reports/sales/top-items:
 *   get:
 *     tags: [Admin Reports]
 *     summary: Top sold items, sortable by revenue/orders/rating and filterable by brand
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Top sold items for the requested date range.
 */
adminReportsRouter.get(
  "/sales/top-items",
  validate({ query: AdminReportTopItemsQuerySchema }),
  getAdminReportTopItemsController,
);

/**
 * @openapi
 * /admin/reports/sales/by-brand:
 *   get:
 *     tags: [Admin Reports]
 *     summary: Revenue split by brand across the outlet
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Revenue-by-brand breakdown for the requested date range.
 */
adminReportsRouter.get(
  "/sales/by-brand",
  validate({ query: AdminReportSalesQuerySchema }),
  getAdminReportByBrandController,
);

/**
 * @openapi
 * /admin/reports/sales/item-feedback:
 *   get:
 *     tags: [Admin Reports]
 *     summary: Item feedback overview — avg rating, review count, and top snippet per item
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Item feedback overview for the requested date range.
 */
adminReportsRouter.get(
  "/sales/item-feedback",
  validate({ query: AdminReportSalesQuerySchema }),
  getAdminReportItemFeedbackController,
);

/**
 * @openapi
 * /admin/reports/sales/export:
 *   get:
 *     tags: [Admin Reports]
 *     summary: Export the top sold items table as CSV
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: CSV export of the sales report.
 */
adminReportsRouter.get(
  "/sales/export",
  validate({ query: AdminReportExportQuerySchema }),
  exportAdminReportController,
);
