import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  createAdminCategoryController,
  deleteAdminCategoryController,
  listAdminCategoriesController,
  updateAdminCategoryController,
} from "@/modules/admin/catalog/categories.controller.js";
import {
  AdminCreateCategorySchema,
  AdminUpdateCategorySchema,
  kitchenCategoryIdParamsSchema,
  kitchenCategoryParamsSchema,
} from "@/modules/admin/catalog/categories.schemas.js";
import {
  listAdminKitchensController,
  updateAdminKitchenStatusController,
} from "@/modules/admin/catalog/kitchens.controller.js";
import {
  AdminUpdateKitchenStatusSchema,
  kitchenIdParamsSchema,
} from "@/modules/admin/catalog/kitchens.schemas.js";
import {
  createAdminMenuItemController,
  deleteAdminMenuItemController,
  listAdminMenuItemsController,
  updateAdminMenuItemController,
  updateAdminMenuItemPriceController,
  updateAdminMenuItemStatusController,
} from "@/modules/admin/catalog/menu-items.controller.js";
import {
  AdminCreateMenuItemSchema,
  AdminListMenuItemsQuerySchema,
  AdminUpdateMenuItemPriceSchema,
  AdminUpdateMenuItemSchema,
  AdminUpdateMenuItemStatusSchema,
  menuItemIdParamsSchema,
} from "@/modules/admin/catalog/menu-items.schemas.js";

export const catalogRouter: ExpressRouter = Router();

catalogRouter.get("/kitchens", listAdminKitchensController);
catalogRouter.patch(
  "/kitchens/:id",
  validate({
    params: kitchenIdParamsSchema,
    body: AdminUpdateKitchenStatusSchema,
  }),
  updateAdminKitchenStatusController,
);

catalogRouter.get(
  "/kitchens/:kitchenId/categories",
  validate({ params: kitchenCategoryParamsSchema }),
  listAdminCategoriesController,
);
catalogRouter.post(
  "/kitchens/:kitchenId/categories",
  validate({
    params: kitchenCategoryParamsSchema,
    body: AdminCreateCategorySchema,
  }),
  createAdminCategoryController,
);
catalogRouter.patch(
  "/kitchens/:kitchenId/categories/:categoryId",
  validate({
    params: kitchenCategoryIdParamsSchema,
    body: AdminUpdateCategorySchema,
  }),
  updateAdminCategoryController,
);
catalogRouter.delete(
  "/kitchens/:kitchenId/categories/:categoryId",
  validate({ params: kitchenCategoryIdParamsSchema }),
  deleteAdminCategoryController,
);

catalogRouter.get(
  "/menu-items",
  validate({ query: AdminListMenuItemsQuerySchema }),
  listAdminMenuItemsController,
);
catalogRouter.post(
  "/menu-items",
  validate({ body: AdminCreateMenuItemSchema }),
  createAdminMenuItemController,
);
catalogRouter.patch(
  "/menu-items/:id",
  validate({
    params: menuItemIdParamsSchema,
    body: AdminUpdateMenuItemSchema,
  }),
  updateAdminMenuItemController,
);
catalogRouter.patch(
  "/menu-items/:id/price",
  validate({
    params: menuItemIdParamsSchema,
    body: AdminUpdateMenuItemPriceSchema,
  }),
  updateAdminMenuItemPriceController,
);
catalogRouter.patch(
  "/menu-items/:id/status",
  validate({
    params: menuItemIdParamsSchema,
    body: AdminUpdateMenuItemStatusSchema,
  }),
  updateAdminMenuItemStatusController,
);
catalogRouter.delete(
  "/menu-items/:id",
  validate({ params: menuItemIdParamsSchema }),
  deleteAdminMenuItemController,
);
