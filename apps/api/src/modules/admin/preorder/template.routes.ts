import { Router, type Router as ExpressRouter } from "express";

import { revalidatePublicCacheOnMutation } from "@/middleware/revalidate-public.js";
import { validate } from "@/middleware/validate.js";
import {
  createAdminPreOrderTemplateController,
  createAdminPreOrderTemplateItemController,
  deactivateAdminPreOrderTemplateController,
  deactivateAdminPreOrderTemplateItemController,
  listAdminPreOrderTemplatesController,
  publishAdminPreOrderTemplateController,
  updateAdminPreOrderTemplateController,
  updateAdminPreOrderTemplateItemController,
} from "@/modules/admin/preorder/template.controller.js";
import {
  AdminCreatePreOrderTemplateItemSchema,
  AdminCreatePreOrderTemplateSchema,
  AdminListPreOrderTemplatesQuerySchema,
  AdminPublishPreOrderTemplateSchema,
  AdminUpdatePreOrderTemplateItemSchema,
  AdminUpdatePreOrderTemplateSchema,
  adminPreOrderTemplateIdParamsSchema,
  adminPreOrderTemplateItemIdParamsSchema,
} from "@/modules/admin/preorder/template.schemas.js";

export const adminPreorderTemplateRouter: ExpressRouter = Router();

// Publishing/editing preorder templates changes the public preorder menus.
adminPreorderTemplateRouter.use(
  revalidatePublicCacheOnMutation(["public-preorder"]),
);

adminPreorderTemplateRouter.get(
  "/templates",
  validate({ query: AdminListPreOrderTemplatesQuerySchema }),
  listAdminPreOrderTemplatesController,
);

adminPreorderTemplateRouter.post(
  "/templates",
  validate({ body: AdminCreatePreOrderTemplateSchema }),
  createAdminPreOrderTemplateController,
);

adminPreorderTemplateRouter.patch(
  "/templates/:templateId",
  validate({
    params: adminPreOrderTemplateIdParamsSchema,
    body: AdminUpdatePreOrderTemplateSchema,
  }),
  updateAdminPreOrderTemplateController,
);

adminPreorderTemplateRouter.delete(
  "/templates/:templateId",
  validate({ params: adminPreOrderTemplateIdParamsSchema }),
  deactivateAdminPreOrderTemplateController,
);

adminPreorderTemplateRouter.post(
  "/templates/:templateId/items",
  validate({
    params: adminPreOrderTemplateIdParamsSchema,
    body: AdminCreatePreOrderTemplateItemSchema,
  }),
  createAdminPreOrderTemplateItemController,
);

adminPreorderTemplateRouter.patch(
  "/templates/:templateId/items/:itemId",
  validate({
    params: adminPreOrderTemplateItemIdParamsSchema,
    body: AdminUpdatePreOrderTemplateItemSchema,
  }),
  updateAdminPreOrderTemplateItemController,
);

adminPreorderTemplateRouter.delete(
  "/templates/:templateId/items/:itemId",
  validate({ params: adminPreOrderTemplateItemIdParamsSchema }),
  deactivateAdminPreOrderTemplateItemController,
);

adminPreorderTemplateRouter.post(
  "/templates/:templateId/publish",
  validate({
    params: adminPreOrderTemplateIdParamsSchema,
    body: AdminPublishPreOrderTemplateSchema,
  }),
  publishAdminPreOrderTemplateController,
);
