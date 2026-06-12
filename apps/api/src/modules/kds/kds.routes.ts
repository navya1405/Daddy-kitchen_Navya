import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  attachAuthorizationContext,
  requireOutletStaffRole,
  requireSignedInUser,
} from "@/modules/auth/authz.middleware.js";
import { listDeliveryStaffAvailabilityController } from "@/modules/delivery/delivery.controller.js";
import { deliveryStaffAvailabilityParamsSchema } from "@/modules/delivery/delivery.schemas.js";

import {
  acceptKdsOrderController,
  cancelKdsOrderController,
  collectKdsOrderBalanceController,
  getKdsOrderController,
  handoverKdsOrderController,
  listKdsOrdersController,
  setKdsDeliveryAssignmentController,
  updateKdsDeliveryStatusController,
  updateKdsOrderItemStatusController,
  updateKdsOrderStatusController,
} from "./kds.controller.js";
import {
  KdsCollectBalanceRequestSchema,
  KdsDeliveryAssignmentRequestSchema,
  KdsDeliveryStatusRequestSchema,
  KdsHandoverRequestSchema,
  KdsOrderAcceptRequestSchema,
  KdsOrderCancelRequestSchema,
  KdsOrderItemStatusRequestSchema,
  KdsOrderStatusRequestSchema,
  kdsListParamsSchema,
  kdsListQuerySchema,
  kdsOrderItemParamsSchema,
  kdsOrderParamsSchema,
} from "./kds.schemas.js";

export const kdsRouter: ExpressRouter = Router();

kdsRouter.use(attachAuthorizationContext, requireSignedInUser);

const requireKitchenStaff = requireOutletStaffRole("kitchen_staff");
const requireCounterStaff = requireOutletStaffRole("counter_staff");
const requireKitchenOrCounterStaff = requireOutletStaffRole(
  "kitchen_staff",
  "counter_staff",
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/delivery-staff:
 *   get:
 *     tags: [KDS]
 *     summary: List delivery staff ranked by current assignment load
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     responses:
 *       200:
 *         description: Delivery staff availability list.
 */
kdsRouter.get(
  "/outlets/:outletCode/delivery-staff",
  validate({ params: deliveryStaffAvailabilityParamsSchema }),
  requireKitchenStaff,
  listDeliveryStaffAvailabilityController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/orders/{orderId}:
 *   get:
 *     tags: [KDS]
 *     summary: Get staff-safe operational order detail
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsOrderIdParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     responses:
 *       200:
 *         description: KDS order detail.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderDetailResponse'
 */
kdsRouter.get(
  "/outlets/:outletCode/orders/:orderId",
  validate({ params: kdsOrderParamsSchema }),
  requireKitchenOrCounterStaff,
  getKdsOrderController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/orders/{orderId}/accept:
 *   post:
 *     tags: [KDS]
 *     summary: Accept a placed order (placed -> confirmed)
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsOrderIdParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KdsOrderAcceptRequest'
 *     responses:
 *       200:
 *         description: Updated order detail.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderDetailResponse'
 */
kdsRouter.post(
  "/outlets/:outletCode/orders/:orderId/accept",
  validate({ params: kdsOrderParamsSchema, body: KdsOrderAcceptRequestSchema }),
  requireKitchenStaff,
  acceptKdsOrderController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/orders/{orderId}/cancel:
 *   post:
 *     tags: [KDS]
 *     summary: Cancel an order from placed/confirmed/preparing
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsOrderIdParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KdsOrderCancelRequest'
 *     responses:
 *       200:
 *         description: Updated order detail.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderDetailResponse'
 */
kdsRouter.post(
  "/outlets/:outletCode/orders/:orderId/cancel",
  validate({ params: kdsOrderParamsSchema, body: KdsOrderCancelRequestSchema }),
  requireKitchenStaff,
  cancelKdsOrderController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/orders/{orderId}/status:
 *   post:
 *     tags: [KDS]
 *     summary: Move order to a new status with strict transition rules
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsOrderIdParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KdsOrderStatusRequest'
 *     responses:
 *       200:
 *         description: Updated order detail.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderDetailResponse'
 */
kdsRouter.post(
  "/outlets/:outletCode/orders/:orderId/status",
  validate({ params: kdsOrderParamsSchema, body: KdsOrderStatusRequestSchema }),
  requireKitchenStaff,
  updateKdsOrderStatusController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/orders/{orderId}/items/{itemId}/status:
 *   post:
 *     tags: [KDS]
 *     summary: Update a single order item's preparation status
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsOrderIdParam'
 *       - $ref: '#/components/parameters/KdsOrderItemIdParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KdsOrderItemStatusRequest'
 *     responses:
 *       200:
 *         description: Updated order detail.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderDetailResponse'
 */
kdsRouter.post(
  "/outlets/:outletCode/orders/:orderId/items/:itemId/status",
  validate({
    params: kdsOrderItemParamsSchema,
    body: KdsOrderItemStatusRequestSchema,
  }),
  requireKitchenStaff,
  updateKdsOrderItemStatusController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/orders/{orderId}/collect-balance:
 *   post:
 *     tags: [KDS]
 *     summary: Collect remaining balance at counter
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsOrderIdParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KdsCollectBalanceRequest'
 *     responses:
 *       200:
 *         description: Updated order detail.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderDetailResponse'
 */
kdsRouter.post(
  "/outlets/:outletCode/orders/:orderId/collect-balance",
  validate({
    params: kdsOrderParamsSchema,
    body: KdsCollectBalanceRequestSchema,
  }),
  requireCounterStaff,
  collectKdsOrderBalanceController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/orders/{orderId}/handover:
 *   post:
 *     tags: [KDS]
 *     summary: Counter handover for pickup/pre-order pickup (ready -> collected)
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsOrderIdParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KdsHandoverRequest'
 *     responses:
 *       200:
 *         description: Updated order detail.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderDetailResponse'
 */
kdsRouter.post(
  "/outlets/:outletCode/orders/:orderId/handover",
  validate({ params: kdsOrderParamsSchema, body: KdsHandoverRequestSchema }),
  requireCounterStaff,
  handoverKdsOrderController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/orders/{orderId}/delivery-assignment:
 *   post:
 *     tags: [KDS]
 *     summary: Upsert delivery assignment for a delivery order
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsOrderIdParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KdsDeliveryAssignmentRequest'
 *     responses:
 *       200:
 *         description: Updated order detail.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderDetailResponse'
 */
kdsRouter.post(
  "/outlets/:outletCode/orders/:orderId/delivery-assignment",
  validate({
    params: kdsOrderParamsSchema,
    body: KdsDeliveryAssignmentRequestSchema,
  }),
  requireKitchenStaff,
  setKdsDeliveryAssignmentController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/orders/{orderId}/delivery-status:
 *   post:
 *     tags: [KDS]
 *     summary: Update delivery status and matching order status
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsOrderIdParam'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/KdsDeliveryStatusRequest'
 *     responses:
 *       200:
 *         description: Updated order detail.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderDetailResponse'
 */
kdsRouter.post(
  "/outlets/:outletCode/orders/:orderId/delivery-status",
  validate({
    params: kdsOrderParamsSchema,
    body: KdsDeliveryStatusRequestSchema,
  }),
  requireKitchenStaff,
  updateKdsDeliveryStatusController,
);

/**
 * @openapi
 * /kds/outlets/{outletCode}/{station}/{view}:
 *   get:
 *     tags: [KDS]
 *     summary: List KDS orders for an outlet station view
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KdsStationParam'
 *       - $ref: '#/components/parameters/KdsViewParam'
 *       - $ref: '#/components/parameters/KdsListSearchQuery'
 *       - $ref: '#/components/parameters/KdsListTimingQuery'
 *       - $ref: '#/components/parameters/KdsListFulfillmentTypeQuery'
 *       - $ref: '#/components/parameters/KdsListCategoryIdsQuery'
 *       - $ref: '#/components/parameters/MarketHeader'
 *     responses:
 *       200:
 *         description: KDS order list.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/KdsOrderListResponse'
 */
kdsRouter.get(
  "/outlets/:outletCode/:station/:view",
  validate({ params: kdsListParamsSchema, query: kdsListQuerySchema }),
  (req, res, next) => {
    const guard =
      req.params.station === "counter"
        ? requireCounterStaff
        : requireKitchenStaff;
    return guard(req, res, next);
  },
  listKdsOrdersController,
);
