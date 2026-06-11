import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import { attachAuthorizationContext } from "@/modules/auth/authz.middleware.js";

import {
  cancelOrderController,
  createOrderController,
  getOrderController,
  getOrderEventsController,
  listGuestTrackedOrdersController,
} from "./orders.controller.js";
import {
  PublicOrderCancelRequestSchema,
  PublicOrderCreateRequestSchema,
  publicOrderParamsSchema,
} from "./orders.schemas.js";

export const ordersRouter: ExpressRouter = Router();

ordersRouter.use(attachAuthorizationContext);

/**
 * @openapi
 * /orders:
 *   post:
 *     tags: [Orders]
 *     summary: Create a guest COD or pay-at-pickup order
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
 *         description: Guest order created.
 */
ordersRouter.post(
  "/",
  validate({ body: PublicOrderCreateRequestSchema }),
  createOrderController,
);

/**
 * @openapi
 * /orders/tracked:
 *   get:
 *     tags: [Orders]
 *     summary: List guest orders tracked by current browser cookies
 *     responses:
 *       200:
 *         description: Customer-safe tracked guest order summaries.
 */
ordersRouter.get("/tracked", listGuestTrackedOrdersController);

/**
 * @openapi
 * /orders/{publicId}:
 *   get:
 *     tags: [Orders]
 *     summary: Get customer-safe order details
 *     responses:
 *       200:
 *         description: Order details.
 */
ordersRouter.get(
  "/:publicId",
  validate({ params: publicOrderParamsSchema }),
  getOrderController,
);

/**
 * @openapi
 * /orders/{publicId}/events:
 *   get:
 *     tags: [Orders]
 *     summary: Get customer-safe order timeline events
 *     responses:
 *       200:
 *         description: Order timeline events.
 */
ordersRouter.get(
  "/:publicId/events",
  validate({ params: publicOrderParamsSchema }),
  getOrderEventsController,
);

/**
 * @openapi
 * /orders/{publicId}/cancel:
 *   post:
 *     tags: [Orders]
 *     summary: Cancel a customer preorder and create pending refunds when eligible
 *     responses:
 *       200:
 *         description: Preorder cancellation result.
 */
ordersRouter.post(
  "/:publicId/cancel",
  validate({
    params: publicOrderParamsSchema,
    body: PublicOrderCancelRequestSchema,
  }),
  cancelOrderController,
);
