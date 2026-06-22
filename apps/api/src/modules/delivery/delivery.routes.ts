import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  attachAuthorizationContext,
  requireDeliveryStaff,
  requireSignedInUser,
} from "@/modules/auth/authz.middleware.js";

import {
  collectDeliveryPaymentController,
  getDeliveryOrderController,
  getDeliveryProfileController,
  listDeliveryHistoryController,
  listDeliveryOrdersController,
  markDeliveryDeliveredController,
  markDeliveryFailedController,
  markDeliveryPickedUpController,
  updateDeliveryEtaController,
} from "./delivery.controller.js";
import {
  DeliveryEtaRequestSchema,
  DeliveryFailedRequestSchema,
  DeliveryHistoryQuerySchema,
  DeliveryListQuerySchema,
  deliveryOrderParamsSchema,
} from "./delivery.schemas.js";

export const deliveryRouter: ExpressRouter = Router();

deliveryRouter.use(
  attachAuthorizationContext,
  requireSignedInUser,
  requireDeliveryStaff,
);

/**
 * @openapi
 * /delivery/me:
 *   get:
 *     tags: [Delivery]
 *     summary: Get the signed-in rider profile
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Delivery partner profile.
 */
deliveryRouter.get("/me", getDeliveryProfileController);

/**
 * @openapi
 * /delivery/me/orders:
 *   get:
 *     tags: [Delivery]
 *     summary: List the rider's orders in a status bucket
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - in: query
 *         name: bucket
 *         required: true
 *         schema:
 *           type: string
 *           enum: [assigned, active, completed]
 *       - in: query
 *         name: outletCode
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Rider order list.
 */
deliveryRouter.get(
  "/me/orders",
  validate({ query: DeliveryListQuerySchema }),
  listDeliveryOrdersController,
);

/**
 * @openapi
 * /delivery/me/orders/{orderId}:
 *   get:
 *     tags: [Delivery]
 *     summary: Get rider-scoped order detail
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Delivery order detail.
 */
deliveryRouter.get(
  "/me/orders/:orderId",
  validate({ params: deliveryOrderParamsSchema }),
  getDeliveryOrderController,
);

/**
 * @openapi
 * /delivery/me/orders/{orderId}/picked-up:
 *   post:
 *     tags: [Delivery]
 *     summary: Rider confirms pickup from the outlet
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Updated delivery order detail.
 */
deliveryRouter.post(
  "/me/orders/:orderId/picked-up",
  validate({ params: deliveryOrderParamsSchema }),
  markDeliveryPickedUpController,
);

/**
 * @openapi
 * /delivery/me/orders/{orderId}/delivered:
 *   post:
 *     tags: [Delivery]
 *     summary: Rider confirms delivery to the customer
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Updated delivery order detail.
 */
deliveryRouter.post(
  "/me/orders/:orderId/delivered",
  validate({ params: deliveryOrderParamsSchema }),
  markDeliveryDeliveredController,
);

/**
 * @openapi
 * /delivery/me/orders/{orderId}/collect-payment:
 *   post:
 *     tags: [Delivery]
 *     summary: Rider confirms COD money collection
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Updated delivery order detail.
 */
deliveryRouter.post(
  "/me/orders/:orderId/collect-payment",
  validate({ params: deliveryOrderParamsSchema }),
  collectDeliveryPaymentController,
);

/**
 * @openapi
 * /delivery/me/orders/{orderId}/failed:
 *   post:
 *     tags: [Delivery]
 *     summary: Rider reports a failed delivery
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reason]
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Updated delivery order detail.
 */
deliveryRouter.post(
  "/me/orders/:orderId/failed",
  validate({
    params: deliveryOrderParamsSchema,
    body: DeliveryFailedRequestSchema,
  }),
  markDeliveryFailedController,
);

/**
 * @openapi
 * /delivery/me/orders/{orderId}/eta:
 *   patch:
 *     tags: [Delivery]
 *     summary: Rider updates the manual delivery ETA
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Updated delivery order detail.
 */
deliveryRouter.patch(
  "/me/orders/:orderId/eta",
  validate({
    params: deliveryOrderParamsSchema,
    body: DeliveryEtaRequestSchema,
  }),
  updateDeliveryEtaController,
);

/**
 * @openapi
 * /delivery/me/history:
 *   get:
 *     tags: [Delivery]
 *     summary: Rider delivery history within a date range
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: outletCode
 *         schema:
 *           type: string
 *       - in: query
 *         name: cursor
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Delivery history list.
 */
deliveryRouter.get(
  "/me/history",
  validate({ query: DeliveryHistoryQuerySchema }),
  listDeliveryHistoryController,
);
