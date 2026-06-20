import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import { attachAuthorizationContext } from "@/modules/auth/authz.middleware.js";

import { quoteCheckoutController } from "./checkout.controller.js";
import { PublicCheckoutQuoteRequestSchema } from "./checkout.schemas.js";

export const checkoutRouter: ExpressRouter = Router();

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
