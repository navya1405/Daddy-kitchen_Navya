import { Router, type Router as ExpressRouter } from "express";

import { revalidatePublicCacheOnMutation } from "@/middleware/revalidate-public.js";
import { validate } from "@/middleware/validate.js";
import {
  createAdminPreOrderSlotController,
  createAdminPreOrderSlotItemController,
  deactivateAdminPreOrderSlotController,
  deactivateAdminPreOrderSlotItemController,
  getAdminPreOrderDashboardController,
  listAdminPreOrderSlotsController,
  updateAdminPreOrderSlotController,
  updateAdminPreOrderSlotItemController,
} from "@/modules/admin/preorder/preorder.controller.js";
import {
  AdminCreatePreOrderSlotItemSchema,
  AdminCreatePreOrderSlotSchema,
  AdminListPreOrderSlotsQuerySchema,
  AdminPreOrderDashboardQuerySchema,
  AdminUpdatePreOrderSlotItemSchema,
  AdminUpdatePreOrderSlotSchema,
  adminPreOrderSlotIdParamsSchema,
  adminPreOrderSlotItemIdParamsSchema,
} from "@/modules/admin/preorder/preorder.schemas.js";

export const adminPreorderRouter: ExpressRouter = Router();

// Preorder slot/item edits change the public preorder home payload.
adminPreorderRouter.use(
  revalidatePublicCacheOnMutation(["public-preorder"]),
);

adminPreorderRouter.get(
  "/dashboard",
  validate({ query: AdminPreOrderDashboardQuerySchema }),
  getAdminPreOrderDashboardController,
);

adminPreorderRouter.get(
  "/slots",
  validate({ query: AdminListPreOrderSlotsQuerySchema }),
  listAdminPreOrderSlotsController,
);

adminPreorderRouter.post(
  "/slots",
  validate({ body: AdminCreatePreOrderSlotSchema }),
  createAdminPreOrderSlotController,
);

adminPreorderRouter.patch(
  "/slots/:slotId",
  validate({
    params: adminPreOrderSlotIdParamsSchema,
    body: AdminUpdatePreOrderSlotSchema,
  }),
  updateAdminPreOrderSlotController,
);

adminPreorderRouter.delete(
  "/slots/:slotId",
  validate({ params: adminPreOrderSlotIdParamsSchema }),
  deactivateAdminPreOrderSlotController,
);

adminPreorderRouter.post(
  "/slots/:slotId/items",
  validate({
    params: adminPreOrderSlotIdParamsSchema,
    body: AdminCreatePreOrderSlotItemSchema,
  }),
  createAdminPreOrderSlotItemController,
);

adminPreorderRouter.patch(
  "/slots/:slotId/items/:itemId",
  validate({
    params: adminPreOrderSlotItemIdParamsSchema,
    body: AdminUpdatePreOrderSlotItemSchema,
  }),
  updateAdminPreOrderSlotItemController,
);

adminPreorderRouter.delete(
  "/slots/:slotId/items/:itemId",
  validate({ params: adminPreOrderSlotItemIdParamsSchema }),
  deactivateAdminPreOrderSlotItemController,
);
