import { Router, type Router as ExpressRouter } from "express";

import { createApiSuccess } from "@repo/shared";

export const healthRouter: ExpressRouter = Router();

healthRouter.get("/health", (req, res) => {
  res.json(
    createApiSuccess({
      status: "ok",
      app: "api",
      market: req.context.market.market,
      stage: req.context.stage,
      timestamp: new Date().toISOString(),
      requestId: req.context.requestId,
    }),
  );
});
