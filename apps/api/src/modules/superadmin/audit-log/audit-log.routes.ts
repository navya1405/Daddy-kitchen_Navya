import { Router, type Router as ExpressRouter } from "express";

import {
  SuperAdminAuditLogExportQuerySchema,
  SuperAdminAuditLogQuerySchema,
} from "@repo/shared";

import { validate } from "@/middleware/validate.js";
import {
  exportSuperAdminAuditLogController,
  getSuperAdminAuditLogController,
  getSuperAdminRecentAuditLogController,
} from "@/modules/superadmin/audit-log/audit-log.controller.js";

// Read-only, country-scoped audit-log viewer (FR-166–172). The market is resolved
// from the request context; there is no market filter (separate DB per country).
export const superAdminAuditLogRouter: ExpressRouter = Router();

/**
 * @openapi
 * /superadmin/audit-log/recent:
 *   get:
 *     tags: [Superadmin]
 *     summary: 16 most recent audit-log entries
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Most recent audit entries for the settings-page panel.
 */
superAdminAuditLogRouter.get(
  "/recent",
  getSuperAdminRecentAuditLogController,
);

/**
 * @openapi
 * /superadmin/audit-log/export:
 *   get:
 *     tags: [Superadmin]
 *     summary: Export the filtered audit log as CSV
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: CSV of the entire filtered audit-log set.
 */
superAdminAuditLogRouter.get(
  "/export",
  validate({ query: SuperAdminAuditLogExportQuerySchema }),
  exportSuperAdminAuditLogController,
);

/**
 * @openapi
 * /superadmin/audit-log:
 *   get:
 *     tags: [Superadmin]
 *     summary: Full audit log with filters and pagination
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Filterable, paginated audit-log page with filter facets.
 */
superAdminAuditLogRouter.get(
  "/",
  validate({ query: SuperAdminAuditLogQuerySchema }),
  getSuperAdminAuditLogController,
);
