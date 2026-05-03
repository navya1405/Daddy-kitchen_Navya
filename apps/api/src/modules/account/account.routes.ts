import { Router, type Router as ExpressRouter } from "express";

import {
  attachAuthorizationContext,
  requireSignedInUser,
} from "@/modules/auth/authz.middleware.js";
import { getCurrentAccountController } from "@/modules/account/account.controller.js";

export const accountRouter: ExpressRouter = Router();

accountRouter.use(attachAuthorizationContext, requireSignedInUser);

/**
 * @openapi
 * /account/me:
 *   get:
 *     tags: [Account]
 *     summary: Get current account
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Signed-in account details.
 */
accountRouter.get("/me", getCurrentAccountController);
