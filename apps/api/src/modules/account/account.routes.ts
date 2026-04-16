import { Router, type Router as ExpressRouter } from "express";

import {
  attachAuthorizationContext,
  requireSignedInUser,
} from "@/modules/auth/authz.middleware.js";
import { getCurrentAccountController } from "@/modules/account/account.controller.js";

export const accountRouter: ExpressRouter = Router();

accountRouter.use(attachAuthorizationContext, requireSignedInUser);

accountRouter.get("/account/me", getCurrentAccountController);
