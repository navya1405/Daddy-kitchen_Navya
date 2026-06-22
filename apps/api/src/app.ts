import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";

import { readApiConfig } from "@/config/api-config.js";
import { createSwaggerRouter } from "@/docs/swagger.js";
import { errorHandler } from "@/middleware/error-handler.js";
import { apiRateLimiter } from "@/middleware/rate-limit.js";
import { notFoundHandler } from "@/middleware/not-found.js";
import { requestLoggerMiddleware } from "@/middleware/request-logger.js";
import { requestContextMiddleware } from "@/middleware/request-context.js";
import { attachAuthorizationContext } from "@/modules/auth/authz.middleware.js";
import { paymentWebhookRouter } from "@/modules/payment/payment.routes.js";
import { apiRouter } from "@/routes.js";

export function createApp(): Express {
  const config = readApiConfig();
  const app = express();

  app.disable("x-powered-by");
  app.use(requestLoggerMiddleware);
  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(helmet());
  app.use(express.urlencoded({ extended: true }));
  app.use(requestContextMiddleware);

  // Webhook routes that need raw-body verification should mount before JSON parsing.
  app.use(
    `${config.apiBasePath}/payment/webhook`,
    express.raw({ type: "application/json" }),
    paymentWebhookRouter,
  );
  app.use(express.json());

  if (config.nodeEnv === "development") {
    app.use(config.apiBasePath, createSwaggerRouter(config));
  }

  app.use(
    config.apiBasePath,
    attachAuthorizationContext,
    apiRateLimiter,
    apiRouter,
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
