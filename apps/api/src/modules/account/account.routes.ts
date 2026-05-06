import { Router, type Router as ExpressRouter } from "express";

import {
  attachAuthorizationContext,
  requireSignedInUser,
} from "@/modules/auth/authz.middleware.js";
import {
  eraseCurrentAccountController,
  getCurrentAccountController,
} from "@/modules/account/account.controller.js";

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

/**
 * @openapi
 * /account/erasure:
 *   post:
 *     tags: [Account]
 *     summary: Erase current account personal data
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Account personal data erased.
 */
accountRouter.post("/erasure", eraseCurrentAccountController);
