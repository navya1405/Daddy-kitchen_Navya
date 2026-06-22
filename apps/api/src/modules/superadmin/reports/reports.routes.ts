import { Router, type Router as ExpressRouter } from "express";

import {
  SuperAdminSalesReportExportQuerySchema,
  SuperAdminSalesReportQuerySchema,
} from "@repo/shared";

import { validate } from "@/middleware/validate.js";
import {
  exportSuperAdminSalesReportController,
  getSuperAdminSalesReportByBrandController,
  getSuperAdminSalesReportFeedbackByBrandController,
  getSuperAdminSalesReportKpisController,
  getSuperAdminSalesReportPreorderSummaryController,
  getSuperAdminSalesReportStorePerformanceController,
  getSuperAdminSalesReportTopItemsController,
} from "@/modules/superadmin/reports/reports.controller.js";

// All routes are country-scoped: the market is resolved from the request
// context by the controllers, so no market query param exists (FR-175 / FR-180).
// Date filters are week / month / 3m / custom (FR-180).
export const superAdminReportsRouter: ExpressRouter = Router();

/**
 * @openapi
 * /superadmin/reports/sales/kpis:
 *   get:
 *     tags: [Superadmin]
 *     summary: Sales report KPIs — revenue, orders, AOV, gift-card revenue, NPS
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Single-market, single-currency sales KPIs for the date range.
 */
superAdminReportsRouter.get(
  "/sales/kpis",
  validate({ query: SuperAdminSalesReportQuerySchema }),
  getSuperAdminSalesReportKpisController,
);

/**
 * @openapi
 * /superadmin/reports/sales/by-brand:
 *   get:
 *     tags: [Superadmin]
 *     summary: Sales by brand across all outlets for the date range
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Per-brand orders, revenue, and avg order with share-of-total.
 */
superAdminReportsRouter.get(
  "/sales/by-brand",
  validate({ query: SuperAdminSalesReportQuerySchema }),
  getSuperAdminSalesReportByBrandController,
);

/**
 * @openapi
 * /superadmin/reports/sales/top-items:
 *   get:
 *     tags: [Superadmin]
 *     summary: Top-selling items across all outlets for the date range
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Ranked items with brand, outlet, orders, revenue, and rating.
 */
superAdminReportsRouter.get(
  "/sales/top-items",
  validate({ query: SuperAdminSalesReportQuerySchema }),
  getSuperAdminSalesReportTopItemsController,
);

/**
 * @openapi
 * /superadmin/reports/sales/store-performance:
 *   get:
 *     tags: [Superadmin]
 *     summary: Store performance across all active outlets for the date range
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Per-store revenue, orders, and rating.
 */
superAdminReportsRouter.get(
  "/sales/store-performance",
  validate({ query: SuperAdminSalesReportQuerySchema }),
  getSuperAdminSalesReportStorePerformanceController,
);

/**
 * @openapi
 * /superadmin/reports/sales/feedback-by-brand:
 *   get:
 *     tags: [Superadmin]
 *     summary: Feedback summary by brand for the date range
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Per-brand avg rating, review count, % positive, top complaint.
 */
superAdminReportsRouter.get(
  "/sales/feedback-by-brand",
  validate({ query: SuperAdminSalesReportQuerySchema }),
  getSuperAdminSalesReportFeedbackByBrandController,
);

/**
 * @openapi
 * /superadmin/reports/sales/preorder-summary:
 *   get:
 *     tags: [Superadmin]
 *     summary: Pre-order summary for the date range
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Pre-order totals, payment-mode split, lifecycle split, revenue.
 */
superAdminReportsRouter.get(
  "/sales/preorder-summary",
  validate({ query: SuperAdminSalesReportQuerySchema }),
  getSuperAdminSalesReportPreorderSummaryController,
);

/**
 * @openapi
 * /superadmin/reports/sales/export:
 *   get:
 *     tags: [Superadmin]
 *     summary: Export the sales report as CSV
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Multi-section CSV of KPIs, by-brand, store performance, top items.
 */
superAdminReportsRouter.get(
  "/sales/export",
  validate({ query: SuperAdminSalesReportExportQuerySchema }),
  exportSuperAdminSalesReportController,
);
