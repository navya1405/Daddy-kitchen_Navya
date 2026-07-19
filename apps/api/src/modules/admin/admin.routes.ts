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
import { dashboardRouter } from "@/modules/admin/dashboard/dashboard.routes.js";
import { adminDeliveryZonesRouter } from "@/modules/admin/delivery-zones/delivery-zones.routes.js";
import { adminFeedbackRouter } from "@/modules/admin/feedback/feedback.routes.js";
import { mediaRouter } from "@/modules/admin/media/media.routes.js";
import { offerRouter } from "@/modules/admin/offer/offer.routes.js";
import { adminOrdersRouter } from "@/modules/admin/orders/orders.routes.js";
import { adminOutletAvailabilityRouter } from "@/modules/admin/outlet-availability/outlet-availability.routes.js";
import { adminPaymentSettingsRouter } from "@/modules/admin/payment-settings/payment-settings.routes.js";
import { adminPreorderRouter } from "@/modules/admin/preorder/preorder.routes.js";
import { adminPreorderTemplateRouter } from "@/modules/admin/preorder/template.routes.js";
import { promotionsRouter } from "@/modules/admin/promotions/promotions.routes.js";
import { adminRefundsRouter } from "@/modules/admin/refunds/refunds.routes.js";
import { adminReportsRouter } from "@/modules/admin/reports/reports.routes.js";
import { staffRouter } from "@/modules/admin/staff/staff.routes.js";
import { adminUsersRouter } from "@/modules/admin/users/users.routes.js";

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

adminRouter.use("/dashboard", dashboardRouter);
adminRouter.use(catalogRouter);
adminRouter.use("/delivery-zones", adminDeliveryZonesRouter);
adminRouter.use("/brands", brandsRouter);
adminRouter.use("/banners", bannerRouter);
adminRouter.use("/offers", offerRouter);
adminRouter.use("/media", mediaRouter);
adminRouter.use("/orders", adminOrdersRouter);
adminRouter.use("/outlet-availability", adminOutletAvailabilityRouter);
adminRouter.use("/payment-settings", adminPaymentSettingsRouter);
adminRouter.use("/feedback", adminFeedbackRouter);
adminRouter.use("/preorder", adminPreorderRouter);
adminRouter.use("/preorder", adminPreorderTemplateRouter);
adminRouter.use("/promotions", promotionsRouter);
adminRouter.use("/refunds", adminRefundsRouter);
adminRouter.use("/reports", adminReportsRouter);
adminRouter.use("/staff", staffRouter);
adminRouter.use("/users", adminUsersRouter);
