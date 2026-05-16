import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";

import {
  validatePublicCartController,
  getPublicCatalogHomeController,
  getPublicHomepageBootstrapController,
  getPublicKitchenMenuController,
  getPublicMenuItemController,
  searchPublicMenuItemsController,
} from "./catalog.controller.js";
import {
  PublicCartValidateRequestSchema,
  PublicCatalogHomeQuerySchema,
  PublicHomepageBootstrapQuerySchema,
  PublicCatalogSearchQuerySchema,
  publicKitchenSlugParamsSchema,
  publicMenuItemParamsSchema,
  publicOutletParamsSchema,
} from "./catalog.schemas.js";

export const catalogRouter: ExpressRouter = Router();

/**
 * @openapi
 * /catalog/outlets/{outletCode}/cart/validate:
 *   post:
 *     tags: [Catalog]
 *     summary: Validate and price a public cart
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *     responses:
 *       200:
 *         description: Canonical cart validation result.
 */
catalogRouter.post(
  "/outlets/:outletCode/cart/validate",
  validate({
    params: publicOutletParamsSchema,
    body: PublicCartValidateRequestSchema,
  }),
  validatePublicCartController,
);

/**
 * @openapi
 * /catalog/home/bootstrap:
 *   get:
 *     tags: [Catalog]
 *     summary: Get public homepage bootstrap payload
 *     responses:
 *       200:
 *         description: Homepage catalogue and outlet selector payload.
 */
catalogRouter.get(
  "/home/bootstrap",
  validate({ query: PublicHomepageBootstrapQuerySchema }),
  getPublicHomepageBootstrapController,
);

/**
 * @openapi
 * /catalog/outlets/{outletCode}/home:
 *   get:
 *     tags: [Catalog]
 *     summary: Get public catalog home payload
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/OrderTimingQuery'
 *       - $ref: '#/components/parameters/FulfillmentTypeQuery'
 *       - $ref: '#/components/parameters/CatalogDateQuery'
 *     responses:
 *       200:
 *         description: Catalog home payload.
 */
catalogRouter.get(
  "/outlets/:outletCode/home",
  validate({
    params: publicOutletParamsSchema,
    query: PublicCatalogHomeQuerySchema,
  }),
  getPublicCatalogHomeController,
);

catalogRouter.get(
  "/outlets/:outletCode/search",
  validate({
    params: publicOutletParamsSchema,
    query: PublicCatalogSearchQuerySchema,
  }),
  searchPublicMenuItemsController,
);

catalogRouter.get(
  "/outlets/:outletCode/kitchens/:kitchenSlug/menu",
  validate({
    params: publicKitchenSlugParamsSchema,
    query: PublicCatalogHomeQuerySchema,
  }),
  getPublicKitchenMenuController,
);

/**
 * @openapi
 * /catalog/outlets/{outletCode}/kitchens/{kitchenId}/menu-items/{slug}:
 *   get:
 *     tags: [Catalog]
 *     summary: Get public menu item
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KitchenIdParam'
 *       - $ref: '#/components/parameters/SlugParam'
 *     responses:
 *       200:
 *         description: Menu item details.
 */
catalogRouter.get(
  "/outlets/:outletCode/kitchens/:kitchenId/menu-items/:slug",
  validate({ params: publicMenuItemParamsSchema }),
  getPublicMenuItemController,
);
