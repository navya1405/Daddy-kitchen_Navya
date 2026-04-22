import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  attachAuthorizationContext,
  requireSuperAdminAccess,
} from "@/modules/auth/authz.middleware.js";
import {
  createOutletController,
  deleteOutletController,
  getSuperAdminDashboardController,
  getSuperAdminPingController,
  grantOutletAdminAccessController,
  listOutletsController,
  listUsersController,
  updateOutletController,
} from "@/modules/superadmin/superadmin.controller.js";
import {
  AdminCreateOutletSchema,
  AdminGrantOutletAccessSchema,
  AdminUpdateOutletSchema,
  outletIdParamsSchema,
} from "@/modules/superadmin/superadmin.schemas.js";

export const superAdminRouter: ExpressRouter = Router();

superAdminRouter.use(attachAuthorizationContext, requireSuperAdminAccess);

superAdminRouter.get("/ping", getSuperAdminPingController);

superAdminRouter.get("/dashboard", getSuperAdminDashboardController);

superAdminRouter.get("/outlets", listOutletsController);

superAdminRouter.post(
  "/outlets",
  validate({ body: AdminCreateOutletSchema }),
  createOutletController,
);

superAdminRouter.put(
  "/outlets/:id",
  validate({
    params: outletIdParamsSchema,
    body: AdminUpdateOutletSchema,
  }),
  updateOutletController,
);

superAdminRouter.delete(
  "/outlets/:id",
  validate({ params: outletIdParamsSchema }),
  deleteOutletController,
);

superAdminRouter.post(
  "/outlets/:id/admin",
  validate({
    params: outletIdParamsSchema,
    body: AdminGrantOutletAccessSchema,
  }),
  grantOutletAdminAccessController,
);

superAdminRouter.get("/users", listUsersController);
