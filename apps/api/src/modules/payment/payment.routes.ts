import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  attachAuthorizationContext,
  requireAdminAccess,
} from "@/modules/auth/authz.middleware.js";

import {
  createPaymentIntentController,
  getPaymentProviderController,
  paymentWebhookController,
  refundPaymentController,
} from "./payment.controller.js";
import {
  PaymentRefundRequestSchema,
  PublicPaymentIntentRequestSchema,
  paymentWebhookProviderParamsSchema,
} from "./payment.schemas.js";

export const paymentRouter: ExpressRouter = Router();
export const paymentWebhookRouter: ExpressRouter = Router();

paymentRouter.use(attachAuthorizationContext);

/**
 * @openapi
 * /payment/provider:
 *   get:
 *     tags: [Payment]
 *     summary: Get the active payment provider for the current market
 *     responses:
 *       200:
 *         description: Active provider.
 */
paymentRouter.get("/provider", getPaymentProviderController);

/**
 * @openapi
 * /payment/intent:
 *   post:
 *     tags: [Payment]
 *     summary: Create a gateway payment intent for an existing order
 *     parameters:
 *       - in: header
 *         name: Idempotency-Key
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *     responses:
 *       201:
 *         description: Payment intent created.
 */
paymentRouter.post(
  "/intent",
  validate({ body: PublicPaymentIntentRequestSchema }),
  createPaymentIntentController,
);

/**
 * @openapi
 * /payment/refund:
 *   post:
 *     tags: [Payment]
 *     summary: Create a gateway refund for a completed payment
 *     parameters:
 *       - in: header
 *         name: Idempotency-Key
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *     responses:
 *       201:
 *         description: Refund requested.
 */
paymentRouter.post(
  "/refund",
  requireAdminAccess,
  validate({ body: PaymentRefundRequestSchema }),
  refundPaymentController,
);

paymentWebhookRouter.post(
  "/:provider",
  validate({ params: paymentWebhookProviderParamsSchema }),
  paymentWebhookController,
);
