import { Router, type Router as ExpressRouter } from "express";

import {
  attachAuthorizationContext,
  requireAdminAccess,
} from "@/modules/auth/authz.middleware.js";
import {
  getAdminDashboardController,
  getAdminPingController,
} from "@/modules/admin/admin.controller.js";
import { brandsRouter } from "@/modules/admin/brands/brands.routes.js";
import { bannerRouter } from "@/modules/admin/banner/banner.routes.js";
import { catalogRouter } from "@/modules/admin/catalog/catalog.routes.js";
import { mediaRouter } from "@/modules/admin/media/media.routes.js";
import { adminPreorderRouter } from "@/modules/admin/preorder/preorder.routes.js";
import { adminPreorderTemplateRouter } from "@/modules/admin/preorder/template.routes.js";
import { promotionsRouter } from "@/modules/admin/promotions/promotions.routes.js";
import { staffRouter } from "@/modules/admin/staff/staff.routes.js";

export const adminRouter: ExpressRouter = Router();

adminRouter.use(attachAuthorizationContext, requireAdminAccess);

/**
 * @openapi
 * /admin/ping:
 *   get:
 *     tags: [Admin]
 *     summary: Check admin access
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Admin access confirmed.
 */
adminRouter.get("/ping", getAdminPingController);

/**
 * @openapi
 * /admin/dashboard:
 *   get:
 *     tags: [Admin]
 *     summary: Get admin dashboard data
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Admin dashboard payload.
 */
adminRouter.get("/dashboard", getAdminDashboardController);

adminRouter.use(catalogRouter);
adminRouter.use("/brands", brandsRouter);
adminRouter.use("/banners", bannerRouter);
adminRouter.use("/media", mediaRouter);
adminRouter.use("/preorder", adminPreorderRouter);
adminRouter.use("/preorder", adminPreorderTemplateRouter);
adminRouter.use("/promotions", promotionsRouter);
adminRouter.use("/staff", staffRouter);
