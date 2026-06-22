import { Router, type Router as ExpressRouter } from "express";

import { getSuperAdminPlatformConfigController } from "@/modules/superadmin/settings/settings.controller.js";

// Country-scoped, read-only platform facts (SA-07). The market is resolved from
// the request context, so there is no market query param. Nothing here is
// mutable — the once-editable settings live in their real, enforced homes.
export const superAdminSettingsRouter: ExpressRouter = Router();

/**
 * @openapi
 * /superadmin/settings/config:
 *   get:
 *     tags: [Superadmin]
 *     summary: Read-only platform configuration facts for this country
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Country currency, tax mode, and payment provider.
 */
superAdminSettingsRouter.get(
  "/config",
  getSuperAdminPlatformConfigController,
);
