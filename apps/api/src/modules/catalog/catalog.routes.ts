import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";

import {
  getPublicMenuItemController,
  listPublicCategoriesController,
  listPublicKitchensController,
  listPublicMenuItemsController,
  listPublicPreOrderSlotsController,
} from "./catalog.controller.js";
import {
  PublicListCategoriesQuerySchema,
  PublicListKitchensQuerySchema,
  PublicListMenuItemsQuerySchema,
  PublicListPreOrderSlotsQuerySchema,
  publicKitchenCategoryParamsSchema,
  publicMenuItemParamsSchema,
  publicOutletParamsSchema,
} from "./catalog.schemas.js";

export const catalogRouter: ExpressRouter = Router();

catalogRouter.get(
  "/outlets/:outletCode/kitchens",
  validate({
    params: publicOutletParamsSchema,
    query: PublicListKitchensQuerySchema,
  }),
  listPublicKitchensController,
);

catalogRouter.get(
  "/outlets/:outletCode/kitchens/:kitchenId/categories",
  validate({
    params: publicKitchenCategoryParamsSchema,
    query: PublicListCategoriesQuerySchema,
  }),
  listPublicCategoriesController,
);

catalogRouter.get(
  "/outlets/:outletCode/menu-items",
  validate({
    params: publicOutletParamsSchema,
    query: PublicListMenuItemsQuerySchema,
  }),
  listPublicMenuItemsController,
);

catalogRouter.get(
  "/outlets/:outletCode/pre-order-slots",
  validate({
    params: publicOutletParamsSchema,
    query: PublicListPreOrderSlotsQuerySchema,
  }),
  listPublicPreOrderSlotsController,
);

catalogRouter.get(
  "/outlets/:outletCode/kitchens/:kitchenId/menu-items/:slug",
  validate({ params: publicMenuItemParamsSchema }),
  getPublicMenuItemController,
);
