import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  listAdminBrandsController,
  updateAdminBrandController,
} from "@/modules/admin/brands/brands.controller.js";
import {
  AdminUpdateBrandSchema,
  adminBrandIdParamsSchema,
} from "@/modules/admin/brands/brands.schemas.js";

export const brandsRouter: ExpressRouter = Router();

brandsRouter.get("/", listAdminBrandsController);

brandsRouter.patch(
  "/:id",
  validate({ params: adminBrandIdParamsSchema, body: AdminUpdateBrandSchema }),
  updateAdminBrandController,
);
