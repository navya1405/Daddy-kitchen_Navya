import { Router, type Router as ExpressRouter } from "express";

import { revalidatePublicCacheOnMutation } from "@/middleware/revalidate-public.js";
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

// Catalog edits change both the instant (delivery/takeaway) and preorder
// menus the public home pages render, so bust both tag families.
catalogRouter.use(
  revalidatePublicCacheOnMutation(["public-catalog", "public-preorder"]),
);

/**
 * @openapi
 * /admin/kitchens:
 *   get:
 *     tags: [Admin Catalog]
 *     summary: List admin kitchens
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Kitchen list.
 */
catalogRouter.get("/kitchens", listAdminKitchensController);

/**
 * @openapi
 * /admin/kitchens/{id}:
 *   patch:
 *     tags: [Admin Catalog]
 *     summary: Update kitchen status
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/KitchenResourceIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdateKitchenStatusInput'
 *     responses:
 *       200:
 *         description: Kitchen updated.
 */
catalogRouter.patch(
  "/kitchens/:id",
  validate({
    params: kitchenIdParamsSchema,
    body: AdminUpdateKitchenStatusSchema,
  }),
  updateAdminKitchenStatusController,
);

/**
 * @openapi
 * /admin/kitchens/{kitchenId}/categories:
 *   get:
 *     tags: [Admin Catalog]
 *     summary: List kitchen categories
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/KitchenIdParam'
 *     responses:
 *       200:
 *         description: Category list.
 */
catalogRouter.get(
  "/kitchens/:kitchenId/categories",
  validate({ params: kitchenCategoryParamsSchema }),
  listAdminCategoriesController,
);

/**
 * @openapi
 * /admin/kitchens/{kitchenId}/categories:
 *   post:
 *     tags: [Admin Catalog]
 *     summary: Create category
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/KitchenIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminCreateCategoryInput'
 *     responses:
 *       201:
 *         description: Category created.
 */
catalogRouter.post(
  "/kitchens/:kitchenId/categories",
  validate({
    params: kitchenCategoryParamsSchema,
    body: AdminCreateCategorySchema,
  }),
  createAdminCategoryController,
);

/**
 * @openapi
 * /admin/kitchens/{kitchenId}/categories/{categoryId}:
 *   patch:
 *     tags: [Admin Catalog]
 *     summary: Update category
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/KitchenIdParam'
 *       - $ref: '#/components/parameters/CategoryIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdateCategoryInput'
 *     responses:
 *       200:
 *         description: Category updated.
 */
catalogRouter.patch(
  "/kitchens/:kitchenId/categories/:categoryId",
  validate({
    params: kitchenCategoryIdParamsSchema,
    body: AdminUpdateCategorySchema,
  }),
  updateAdminCategoryController,
);

/**
 * @openapi
 * /admin/kitchens/{kitchenId}/categories/{categoryId}:
 *   delete:
 *     tags: [Admin Catalog]
 *     summary: Delete category
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/KitchenIdParam'
 *       - $ref: '#/components/parameters/CategoryIdParam'
 *     responses:
 *       200:
 *         description: Category deleted.
 */
catalogRouter.delete(
  "/kitchens/:kitchenId/categories/:categoryId",
  validate({ params: kitchenCategoryIdParamsSchema }),
  deleteAdminCategoryController,
);

/**
 * @openapi
 * /admin/menu-items:
 *   get:
 *     tags: [Admin Catalog]
 *     summary: List menu items
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/AdminMenuKitchenIdQuery'
 *       - $ref: '#/components/parameters/SearchQuery'
 *       - $ref: '#/components/parameters/AdminMenuStatusQuery'
 *     responses:
 *       200:
 *         description: Menu item list.
 */
catalogRouter.get(
  "/menu-items",
  validate({ query: AdminListMenuItemsQuerySchema }),
  listAdminMenuItemsController,
);

/**
 * @openapi
 * /admin/menu-items:
 *   post:
 *     tags: [Admin Catalog]
 *     summary: Create menu item
 *     security:
 *       - BrowserSession: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminCreateMenuItemInput'
 *     responses:
 *       201:
 *         description: Menu item created.
 */
catalogRouter.post(
  "/menu-items",
  validate({ body: AdminCreateMenuItemSchema }),
  createAdminMenuItemController,
);

/**
 * @openapi
 * /admin/menu-items/{id}:
 *   patch:
 *     tags: [Admin Catalog]
 *     summary: Update menu item
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/MenuItemIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdateMenuItemInput'
 *     responses:
 *       200:
 *         description: Menu item updated.
 */
catalogRouter.patch(
  "/menu-items/:id",
  validate({
    params: menuItemIdParamsSchema,
    body: AdminUpdateMenuItemSchema,
  }),
  updateAdminMenuItemController,
);

/**
 * @openapi
 * /admin/menu-items/{id}/price:
 *   patch:
 *     tags: [Admin Catalog]
 *     summary: Update menu item price
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/MenuItemIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdateMenuItemPriceInput'
 *     responses:
 *       200:
 *         description: Menu item price updated.
 */
catalogRouter.patch(
  "/menu-items/:id/price",
  validate({
    params: menuItemIdParamsSchema,
    body: AdminUpdateMenuItemPriceSchema,
  }),
  updateAdminMenuItemPriceController,
);

/**
 * @openapi
 * /admin/menu-items/{id}/status:
 *   patch:
 *     tags: [Admin Catalog]
 *     summary: Update menu item status
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/MenuItemIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdateMenuItemStatusInput'
 *     responses:
 *       200:
 *         description: Menu item status updated.
 */
catalogRouter.patch(
  "/menu-items/:id/status",
  validate({
    params: menuItemIdParamsSchema,
    body: AdminUpdateMenuItemStatusSchema,
  }),
  updateAdminMenuItemStatusController,
);

/**
 * @openapi
 * /admin/menu-items/{id}:
 *   delete:
 *     tags: [Admin Catalog]
 *     summary: Delete menu item
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/MenuItemIdParam'
 *     responses:
 *       200:
 *         description: Menu item deleted.
 */
catalogRouter.delete(
  "/menu-items/:id",
  validate({ params: menuItemIdParamsSchema }),
  deleteAdminMenuItemController,
);
