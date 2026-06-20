import { Router, type Router as ExpressRouter } from "express";

import { attachAuthorizationContext } from "@/modules/auth/authz.middleware.js";
import { validate } from "@/middleware/validate.js";

import { quoteCheckoutController } from "./checkout.controller.js";
import { PublicCheckoutQuoteRequestSchema } from "./checkout.schemas.js";

export const checkoutRouter: ExpressRouter = Router();

// Optional auth: gift card redemption is account-bound, so the quote needs the
// signed-in user (when present) to preview a redemption the buyer can actually use.
checkoutRouter.use(attachAuthorizationContext);

/**
 * @openapi
 * /checkout/quote:
 *   post:
 *     tags: [Checkout]
 *     summary: Quote a public checkout cart
 *     requestBody:
 *       required: true
 *     responses:
 *       200:
 *         description: Server-priced checkout quote.
 */
checkoutRouter.post(
  "/quote",
  validate({ body: PublicCheckoutQuoteRequestSchema }),
  quoteCheckoutController,
);
