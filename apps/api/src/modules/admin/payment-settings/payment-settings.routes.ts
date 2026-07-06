import { Router, type Router as ExpressRouter } from "express";

import { revalidatePublicCacheOnMutation } from "@/middleware/revalidate-public.js";
import { validate } from "@/middleware/validate.js";
import {
  getAdminPaymentSettingsController,
  updateAdminPaymentSettingsController,
} from "@/modules/admin/payment-settings/payment-settings.controller.js";
import { AdminUpdateOutletPaymentSettingsSchema } from "@/modules/admin/payment-settings/payment-settings.schemas.js";

export const adminPaymentSettingsRouter: ExpressRouter = Router();

adminPaymentSettingsRouter.use(
  revalidatePublicCacheOnMutation(["public-catalog"]),
);

/**
 * @openapi
 * /admin/payment-settings:
 *   get:
 *     tags: [Admin]
 *     summary: Get outlet payment settings
 *     security:
 *       - BrowserSession: []
 */
adminPaymentSettingsRouter.get("/", getAdminPaymentSettingsController);

/**
 * @openapi
 * /admin/payment-settings:
 *   patch:
 *     tags: [Admin]
 *     summary: Update outlet payment settings
 *     security:
 *       - BrowserSession: []
 */
adminPaymentSettingsRouter.patch(
  "/",
  validate({ body: AdminUpdateOutletPaymentSettingsSchema }),
  updateAdminPaymentSettingsController,
);
