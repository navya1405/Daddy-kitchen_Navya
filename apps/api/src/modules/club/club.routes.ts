import { Router, type Router as ExpressRouter } from "express";

import { attachAuthorizationContext } from "@/modules/auth/authz.middleware.js";
import { listClubOffersController } from "@/modules/club/club.controller.js";

export const clubRouter: ExpressRouter = Router();

// Optional auth: signed-in customers get audience-targeted offers; guests get
// the newcomer-only subset. No `requireSignedInUser` guard here.
clubRouter.use(attachAuthorizationContext);

/**
 * @openapi
 * /club/offers:
 *   get:
 *     tags: [Club]
 *     summary: List Daddy's Club offers the customer can copy
 *     description: >-
 *       Returns club offers whose order-count audience window matches the
 *       signed-in customer's confirmed-order count. Guests receive only offers
 *       open to newcomers.
 *     responses:
 *       200:
 *         description: Eligible club offers.
 */
clubRouter.get("/offers", listClubOffersController);
