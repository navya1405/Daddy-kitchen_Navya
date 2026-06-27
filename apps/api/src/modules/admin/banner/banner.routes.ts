import { Router, type Router as ExpressRouter } from "express";

import { revalidatePublicCacheOnMutation } from "@/middleware/revalidate-public.js";
import { validate } from "@/middleware/validate.js";
import {
  createAdminBannerController,
  deleteAdminBannerController,
  listAdminBannersController,
  updateAdminBannerController,
} from "@/modules/admin/banner/banner.controller.js";
import {
  AdminCreateBannerSchema,
  AdminUpdateBannerSchema,
  adminBannerIdParamsSchema,
} from "@/modules/admin/banner/banner.schemas.js";

export const bannerRouter: ExpressRouter = Router();

// Banners render in the catalog home payload the public home pages consume.
bannerRouter.use(revalidatePublicCacheOnMutation(["public-catalog"]));

/**
 * @openapi
 * /admin/banners:
 *   get:
 *     tags: [Admin Banners]
 *     summary: List banners
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Banner list.
 */
bannerRouter.get("/", listAdminBannersController);

/**
 * @openapi
 * /admin/banners:
 *   post:
 *     tags: [Admin Banners]
 *     summary: Create banner
 *     security:
 *       - BrowserSession: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminCreateBannerInput'
 *     responses:
 *       201:
 *         description: Banner created.
 */
bannerRouter.post(
  "/",
  validate({ body: AdminCreateBannerSchema }),
  createAdminBannerController,
);

/**
 * @openapi
 * /admin/banners/{id}:
 *   patch:
 *     tags: [Admin Banners]
 *     summary: Update banner
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/BannerIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdateBannerInput'
 *     responses:
 *       200:
 *         description: Banner updated.
 */
bannerRouter.patch(
  "/:id",
  validate({
    params: adminBannerIdParamsSchema,
    body: AdminUpdateBannerSchema,
  }),
  updateAdminBannerController,
);

/**
 * @openapi
 * /admin/banners/{id}:
 *   delete:
 *     tags: [Admin Banners]
 *     summary: Delete banner
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/BannerIdParam'
 *     responses:
 *       200:
 *         description: Banner deleted.
 */
bannerRouter.delete(
  "/:id",
  validate({ params: adminBannerIdParamsSchema }),
  deleteAdminBannerController,
);
