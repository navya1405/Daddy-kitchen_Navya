import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  attachAuthorizationContext,
  requireSuperAdminAccess,
} from "@/modules/auth/authz.middleware.js";
import {
  createOutletController,
  deleteOutletController,
  getSuperAdminDashboardController,
  getSuperAdminPingController,
  grantOutletAdminAccessController,
  listOutletsController,
  listUsersController,
  searchUsersController,
  updateOutletController,
} from "@/modules/superadmin/superadmin.controller.js";
import {
  AdminCreateOutletSchema,
  AdminGrantOutletAccessSchema,
  AdminUpdateOutletSchema,
  AdminUserSearchQuerySchema,
  outletIdParamsSchema,
} from "@/modules/superadmin/superadmin.schemas.js";
import { pricingRouter } from "@/modules/superadmin/pricing/pricing.routes.js";
import { superAdminPromotionsRouter } from "@/modules/superadmin/promotions/promotions.routes.js";
import { superAdminClubRouter } from "@/modules/superadmin/club/club.routes.js";
import { superAdminDashboardRouter } from "@/modules/superadmin/dashboard/dashboard.routes.js";
import { superAdminAdminUsersRouter } from "@/modules/superadmin/admin-users/admin-users.routes.js";
import { superAdminAnalyticsRouter } from "@/modules/superadmin/analytics/analytics.routes.js";
import { superAdminReportsRouter } from "@/modules/superadmin/reports/reports.routes.js";
import { superAdminSettingsRouter } from "@/modules/superadmin/settings/settings.routes.js";
import { superAdminAuditLogRouter } from "@/modules/superadmin/audit-log/audit-log.routes.js";

export const superAdminRouter: ExpressRouter = Router();

superAdminRouter.use(attachAuthorizationContext, requireSuperAdminAccess);

superAdminRouter.use("/pricing-rules", pricingRouter);
superAdminRouter.use("/promotions", superAdminPromotionsRouter);
superAdminRouter.use("/club", superAdminClubRouter);
superAdminRouter.use("/dashboard", superAdminDashboardRouter);
superAdminRouter.use("/admin-users", superAdminAdminUsersRouter);
superAdminRouter.use("/analytics", superAdminAnalyticsRouter);
superAdminRouter.use("/reports", superAdminReportsRouter);
superAdminRouter.use("/settings", superAdminSettingsRouter);
superAdminRouter.use("/audit-log", superAdminAuditLogRouter);

/**
 * @openapi
 * /superadmin/ping:
 *   get:
 *     tags: [Superadmin]
 *     summary: Check superadmin access
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Superadmin access confirmed.
 */
superAdminRouter.get("/ping", getSuperAdminPingController);

/**
 * @openapi
 * /superadmin/dashboard:
 *   get:
 *     tags: [Superadmin]
 *     summary: Get superadmin dashboard data
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Superadmin dashboard payload.
 */
superAdminRouter.get("/dashboard", getSuperAdminDashboardController);

/**
 * @openapi
 * /superadmin/outlets:
 *   get:
 *     tags: [Superadmin]
 *     summary: List outlets
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Outlet list.
 */
superAdminRouter.get("/outlets", listOutletsController);

/**
 * @openapi
 * /superadmin/outlets:
 *   post:
 *     tags: [Superadmin]
 *     summary: Create outlet
 *     security:
 *       - BrowserSession: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminCreateOutletInput'
 *     responses:
 *       201:
 *         description: Outlet created.
 */
superAdminRouter.post(
  "/outlets",
  validate({ body: AdminCreateOutletSchema }),
  createOutletController,
);

/**
 * @openapi
 * /superadmin/outlets/{id}:
 *   put:
 *     tags: [Superadmin]
 *     summary: Update outlet
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/OutletIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdateOutletInput'
 *     responses:
 *       200:
 *         description: Outlet updated.
 */
superAdminRouter.put(
  "/outlets/:id",
  validate({
    params: outletIdParamsSchema,
    body: AdminUpdateOutletSchema,
  }),
  updateOutletController,
);

/**
 * @openapi
 * /superadmin/outlets/{id}:
 *   delete:
 *     tags: [Superadmin]
 *     summary: Delete outlet
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/OutletIdParam'
 *     responses:
 *       200:
 *         description: Outlet deleted.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessFlagResponse'
 */
superAdminRouter.delete(
  "/outlets/:id",
  validate({ params: outletIdParamsSchema }),
  deleteOutletController,
);

/**
 * @openapi
 * /superadmin/outlets/{id}/admin:
 *   post:
 *     tags: [Superadmin]
 *     summary: Grant outlet admin access
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/OutletIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminGrantOutletAccessInput'
 *     responses:
 *       200:
 *         description: Membership created or updated.
 */
superAdminRouter.post(
  "/outlets/:id/admin",
  validate({
    params: outletIdParamsSchema,
    body: AdminGrantOutletAccessSchema,
  }),
  grantOutletAdminAccessController,
);

/**
 * @openapi
 * /superadmin/users:
 *   get:
 *     tags: [Superadmin]
 *     summary: List users
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: User list.
 */
superAdminRouter.get("/users", listUsersController);

/**
 * @openapi
 * /superadmin/users/search:
 *   get:
 *     tags: [Superadmin]
 *     summary: Search registered accounts by email (paginated)
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Paginated matching accounts.
 */
superAdminRouter.get(
  "/users/search",
  validate({ query: AdminUserSearchQuerySchema }),
  searchUsersController,
);
