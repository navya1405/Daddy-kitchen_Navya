import { Router, type Router as ExpressRouter } from "express";

import {
  getHealthController,
  getLivenessController,
  getReadinessController,
} from "@/modules/health/health.controller.js";

export const healthRouter: ExpressRouter = Router();

healthRouter.get("/livez", getLivenessController);
healthRouter.get("/readyz", getReadinessController);
healthRouter.get("/health", getHealthController);
