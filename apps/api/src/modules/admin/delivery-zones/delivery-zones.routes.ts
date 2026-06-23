import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  bulkCreatePostalDeliveryZonesController,
  createAdminDeliveryZoneController,
  deleteAdminDeliveryZoneController,
  listAdminDeliveryZonesController,
  updateAdminDeliveryZoneController,
} from "@/modules/admin/delivery-zones/delivery-zones.controller.js";
import {
  AdminBulkCreatePostalDeliveryZonesSchema,
  AdminCreateDeliveryZoneSchema,
  AdminUpdateDeliveryZoneSchema,
  deliveryZoneIdParamsSchema,
} from "@/modules/admin/delivery-zones/delivery-zones.schemas.js";

export const adminDeliveryZonesRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/delivery-zones:
 *   get:
 *     tags: [Admin Delivery Zones]
 *     summary: List outlet delivery zones
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Delivery zone list.
 */
adminDeliveryZonesRouter.get("/", listAdminDeliveryZonesController);

/**
 * @openapi
 * /admin/delivery-zones:
 *   post:
 *     tags: [Admin Delivery Zones]
 *     summary: Create outlet delivery zone
 *     security:
 *       - BrowserSession: []
 */
adminDeliveryZonesRouter.post(
  "/",
  validate({ body: AdminCreateDeliveryZoneSchema }),
  createAdminDeliveryZoneController,
);

/**
 * @openapi
 * /admin/delivery-zones/bulk-postal-codes:
 *   post:
 *     tags: [Admin Delivery Zones]
 *     summary: Bulk create postal-code delivery zones
 *     security:
 *       - BrowserSession: []
 */
adminDeliveryZonesRouter.post(
  "/bulk-postal-codes",
  validate({ body: AdminBulkCreatePostalDeliveryZonesSchema }),
  bulkCreatePostalDeliveryZonesController,
);

/**
 * @openapi
 * /admin/delivery-zones/{id}:
 *   patch:
 *     tags: [Admin Delivery Zones]
 *     summary: Update outlet delivery zone
 *     security:
 *       - BrowserSession: []
 */
adminDeliveryZonesRouter.patch(
  "/:id",
  validate({ params: deliveryZoneIdParamsSchema, body: AdminUpdateDeliveryZoneSchema }),
  updateAdminDeliveryZoneController,
);

/**
 * @openapi
 * /admin/delivery-zones/{id}:
 *   delete:
 *     tags: [Admin Delivery Zones]
 *     summary: Delete outlet delivery zone
 *     security:
 *       - BrowserSession: []
 */
adminDeliveryZonesRouter.delete(
  "/:id",
  validate({ params: deliveryZoneIdParamsSchema }),
  deleteAdminDeliveryZoneController,
);
