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

superAdminRouter.get("/superadmin/ping", getSuperAdminPingController);

superAdminRouter.get("/superadmin/dashboard", getSuperAdminDashboardController);

superAdminRouter.get("/superadmin/outlets", listOutletsController);

superAdminRouter.post(
  "/superadmin/outlets",
  validate({ body: AdminCreateOutletSchema }),
  createOutletController,
);

superAdminRouter.put(
  "/superadmin/outlets/:id",
  validate({
    params: outletIdParamsSchema,
    body: AdminUpdateOutletSchema,
  }),
  updateOutletController,
);

superAdminRouter.delete(
  "/superadmin/outlets/:id",
  validate({ params: outletIdParamsSchema }),
  deleteOutletController,
);

superAdminRouter.post(
  "/superadmin/outlets/:id/admin",
  validate({
    params: outletIdParamsSchema,
    body: AdminGrantOutletAccessSchema,
  }),
  grantOutletAdminAccessController,
);

superAdminRouter.get("/superadmin/users", listUsersController);
