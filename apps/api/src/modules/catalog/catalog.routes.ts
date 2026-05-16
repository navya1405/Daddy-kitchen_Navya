import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";

import {
  validatePublicCartController,
  getPublicCatalogHomeController,
  getPublicHomepageBootstrapController,
  getPublicMenuItemController,
  listPublicCategoriesController,
  listPublicOutletCategoriesController,
  listPublicKitchensController,
  listPublicMenuItemsController,
  listPublicPreOrderSlotsController,
} from "./catalog.controller.js";
import {
  PublicCartValidateRequestSchema,
  PublicCatalogHomeQuerySchema,
  PublicListCategoriesQuerySchema,
  PublicListOutletCategoriesQuerySchema,
  PublicListKitchensQuerySchema,
  PublicListMenuItemsQuerySchema,
  PublicListPreOrderSlotsQuerySchema,
  PublicHomepageBootstrapQuerySchema,
  publicKitchenCategoryParamsSchema,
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

/**
 * @openapi
 * /catalog/outlets/{outletCode}/kitchens:
 *   get:
 *     tags: [Catalog]
 *     summary: List public kitchens
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/OrderTimingQuery'
 *       - $ref: '#/components/parameters/FulfillmentTypeQuery'
 *       - $ref: '#/components/parameters/CatalogDateQuery'
 *     responses:
 *       200:
 *         description: Kitchen list.
 */
catalogRouter.get(
  "/outlets/:outletCode/kitchens",
  validate({
    params: publicOutletParamsSchema,
    query: PublicListKitchensQuerySchema,
  }),
  listPublicKitchensController,
);

/**
 * @openapi
 * /catalog/outlets/{outletCode}/kitchens/{kitchenId}/categories:
 *   get:
 *     tags: [Catalog]
 *     summary: List public categories
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/KitchenIdParam'
 *       - $ref: '#/components/parameters/OrderTimingQuery'
 *       - $ref: '#/components/parameters/FulfillmentTypeQuery'
 *       - $ref: '#/components/parameters/CatalogDateQuery'
 *     responses:
 *       200:
 *         description: Category list.
 */
catalogRouter.get(
  "/outlets/:outletCode/kitchens/:kitchenId/categories",
  validate({
    params: publicKitchenCategoryParamsSchema,
    query: PublicListCategoriesQuerySchema,
  }),
  listPublicCategoriesController,
);

/**
 * @openapi
 * /catalog/outlets/{outletCode}/categories:
 *   get:
 *     tags: [Catalog]
 *     summary: List public categories across kitchens for an outlet
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/OrderTimingQuery'
 *       - $ref: '#/components/parameters/FulfillmentTypeQuery'
 *       - $ref: '#/components/parameters/CatalogDateQuery'
 *     responses:
 *       200:
 *         description: Category list across kitchens.
 */
catalogRouter.get(
  "/outlets/:outletCode/categories",
  validate({
    params: publicOutletParamsSchema,
    query: PublicListOutletCategoriesQuerySchema,
  }),
  listPublicOutletCategoriesController,
);

/**
 * @openapi
 * /catalog/outlets/{outletCode}/menu-items:
 *   get:
 *     tags: [Catalog]
 *     summary: List public menu items
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/OrderTimingQuery'
 *       - $ref: '#/components/parameters/FulfillmentTypeQuery'
 *       - $ref: '#/components/parameters/CatalogDateQuery'
 *       - $ref: '#/components/parameters/PublicKitchenIdQuery'
 *       - $ref: '#/components/parameters/PublicCategoryIdQuery'
 *       - $ref: '#/components/parameters/SearchQuery'
 *       - $ref: '#/components/parameters/FoodTypeQuery'
 *       - $ref: '#/components/parameters/DietaryTagQuery'
 *       - $ref: '#/components/parameters/PublicMenuSortQuery'
 *     responses:
 *       200:
 *         description: Menu item list.
 */
catalogRouter.get(
  "/outlets/:outletCode/menu-items",
  validate({
    params: publicOutletParamsSchema,
    query: PublicListMenuItemsQuerySchema,
  }),
  listPublicMenuItemsController,
);

/**
 * @openapi
 * /catalog/outlets/{outletCode}/pre-order-slots:
 *   get:
 *     tags: [Catalog]
 *     summary: List pre-order slots
 *     parameters:
 *       - $ref: '#/components/parameters/OutletCodeParam'
 *       - $ref: '#/components/parameters/PublicKitchenIdQuery'
 *       - $ref: '#/components/parameters/CatalogDateQuery'
 *     responses:
 *       200:
 *         description: Pre-order slot list.
 */
catalogRouter.get(
  "/outlets/:outletCode/pre-order-slots",
  validate({
    params: publicOutletParamsSchema,
    query: PublicListPreOrderSlotsQuerySchema,
  }),
  listPublicPreOrderSlotsController,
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
