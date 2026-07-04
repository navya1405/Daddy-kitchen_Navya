import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  attachAuthorizationContext,
  requireAdminAccess,
} from "@/modules/auth/authz.middleware.js";

import {
  createOnlineOrderPaymentIntentController,
  createPaymentIntentController,
  getOnlineOrderPaymentStatusController,
  getPaymentProviderController,
  paymentWebhookController,
  placeOnlineOrderAsHandoffController,
  refundPaymentController,
  retryOnlineOrderPaymentController,
} from "./payment.controller.js";
import {
  PaymentRefundRequestSchema,
  PublicOnlineOrderPaymentIntentRequestSchema,
  PublicPaymentIntentRequestSchema,
  paymentWebhookProviderParamsSchema,
  publicOnlineOrderPaymentParamsSchema,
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

paymentRouter.post(
  "/online-order-intent",
  validate({ body: PublicOnlineOrderPaymentIntentRequestSchema }),
  createOnlineOrderPaymentIntentController,
);

paymentRouter.get(
  "/online-order-intent/:paymentId",
  validate({ params: publicOnlineOrderPaymentParamsSchema }),
  getOnlineOrderPaymentStatusController,
);

paymentRouter.post(
  "/online-order-intent/:paymentId/retry",
  validate({ params: publicOnlineOrderPaymentParamsSchema }),
  retryOnlineOrderPaymentController,
);

paymentRouter.post(
  "/online-order-intent/:paymentId/place-as-handoff",
  validate({ params: publicOnlineOrderPaymentParamsSchema }),
  placeOnlineOrderAsHandoffController,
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
