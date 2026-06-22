import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";

import {
  getPublicPreorderHomeController,
  getPublicPreorderKitchenMenuController,
  listPublicUpcomingPreOrderSlotsController,
  searchPublicPreorderMenuItemsController,
} from "./preorder.controller.js";
import {
  PublicPreorderHomeQuerySchema,
  PublicPreorderQuerySchema,
  PublicPreorderSearchQuerySchema,
  PublicUpcomingPreOrderSlotsQuerySchema,
  publicKitchenSlugParamsSchema,
  publicOutletParamsSchema,
} from "./preorder.schemas.js";

export const preorderRouter: ExpressRouter = Router();

preorderRouter.get(
  "/outlets/:outletCode/home",
  validate({
    params: publicOutletParamsSchema,
    query: PublicPreorderHomeQuerySchema,
  }),
  getPublicPreorderHomeController,
);

preorderRouter.get(
  "/outlets/:outletCode/upcoming-slots",
  validate({
    params: publicOutletParamsSchema,
    query: PublicUpcomingPreOrderSlotsQuerySchema,
  }),
  listPublicUpcomingPreOrderSlotsController,
);

preorderRouter.get(
  "/outlets/:outletCode/kitchens/:kitchenSlug/menu",
  validate({
    params: publicKitchenSlugParamsSchema,
    query: PublicPreorderQuerySchema,
  }),
  getPublicPreorderKitchenMenuController,
);

preorderRouter.get(
  "/outlets/:outletCode/search",
  validate({
    params: publicOutletParamsSchema,
    query: PublicPreorderSearchQuerySchema,
  }),
  searchPublicPreorderMenuItemsController,
);
