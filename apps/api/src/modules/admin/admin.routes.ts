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

adminRouter.get("/admin/ping", getAdminPingController);
adminRouter.get("/admin/dashboard", getAdminDashboardController);
