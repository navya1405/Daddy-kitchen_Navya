import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  assignAdminOrderDeliveryController,
  cancelAdminOrderController,
  exportAdminOrdersController,
  getAdminOrderController,
  getAdminOrderRefundPreviewController,
  listAdminOrderDeliveryPartnersController,
  listAdminOrdersController,
} from "@/modules/admin/orders/orders.controller.js";
import {
  AdminOrderAssignDeliveryRequestSchema,
  AdminOrderCancelRequestSchema,
  AdminOrderExportQuerySchema,
  AdminOrderListQuerySchema,
  adminOrderIdParamsSchema,
} from "@/modules/admin/orders/orders.schemas.js";

export const adminOrdersRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/orders:
 *   get:
 *     tags: [Admin Orders]
 *     summary: List outlet orders with status tabs, search, and pagination
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Paginated outlet orders with per-tab counts.
 */
adminOrdersRouter.get(
  "/",
  validate({ query: AdminOrderListQuerySchema }),
  listAdminOrdersController,
);

/**
 * @openapi
 * /admin/orders/export:
 *   get:
 *     tags: [Admin Orders]
 *     summary: Export outlet orders as CSV
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: CSV download of outlet orders.
 */
adminOrdersRouter.get(
  "/export",
  validate({ query: AdminOrderExportQuerySchema }),
  exportAdminOrdersController,
);

/**
 * @openapi
 * /admin/orders/delivery-partners:
 *   get:
 *     tags: [Admin Orders]
 *     summary: List delivery partners available for assignment at the outlet
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Delivery staff availability.
 */
adminOrdersRouter.get(
  "/delivery-partners",
  listAdminOrderDeliveryPartnersController,
);

/**
 * @openapi
 * /admin/orders/{id}:
 *   get:
 *     tags: [Admin Orders]
 *     summary: Get full order detail with timeline and amendment history
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Order detail.
 */
adminOrdersRouter.get(
  "/:id",
  validate({ params: adminOrderIdParamsSchema }),
  getAdminOrderController,
);

/**
 * @openapi
 * /admin/orders/{id}/refund-preview:
 *   get:
 *     tags: [Admin Orders]
 *     summary: Preview refundable payment split for cancellation
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Refund preview.
 */
adminOrdersRouter.get(
  "/:id/refund-preview",
  validate({ params: adminOrderIdParamsSchema }),
  getAdminOrderRefundPreviewController,
);

/**
 * @openapi
 * /admin/orders/{id}/cancel:
 *   post:
 *     tags: [Admin Orders]
 *     summary: Cancel an order and queue eligible refunds
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Cancelled order detail.
 */
adminOrdersRouter.post(
  "/:id/cancel",
  validate({
    params: adminOrderIdParamsSchema,
    body: AdminOrderCancelRequestSchema,
  }),
  cancelAdminOrderController,
);

/**
 * @openapi
 * /admin/orders/{id}/assign-delivery:
 *   post:
 *     tags: [Admin Orders]
 *     summary: Assign a delivery partner to an order
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Updated order detail with assignment.
 */
adminOrdersRouter.post(
  "/:id/assign-delivery",
  validate({
    params: adminOrderIdParamsSchema,
    body: AdminOrderAssignDeliveryRequestSchema,
  }),
  assignAdminOrderDeliveryController,
);
