import { Router, type Router as ExpressRouter } from "express";

import {
  attachAuthorizationContext,
  requireAdminAccess,
} from "@/modules/auth/authz.middleware.js";
import {
  getAdminDashboardController,
  getAdminPingController,
} from "@/modules/admin/admin.controller.js";

export const adminRouter: ExpressRouter = Router();

adminRouter.use(attachAuthorizationContext, requireAdminAccess);

adminRouter.get("/ping", getAdminPingController);
adminRouter.get("/dashboard", getAdminDashboardController);
