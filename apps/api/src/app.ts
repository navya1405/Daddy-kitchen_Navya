import cors from "cors";
import express, { type Express } from "express";

import { readApiConfig } from "@/config/api-config.js";
import { errorHandler } from "@/middleware/error-handler.js";
import { notFoundHandler } from "@/middleware/not-found.js";
import { requestLoggerMiddleware } from "@/middleware/request-logger.js";
import { requestContextMiddleware } from "@/middleware/request-context.js";
import { accountRouter } from "@/modules/account/account.routes.js";
import { adminRouter } from "@/modules/admin/admin.routes.js";
import { healthRouter } from "@/modules/health/health.routes.js";
import { superAdminRouter } from "@/modules/superadmin/superadmin.routes.js";

export function createApp(): Express {
  const config = readApiConfig();
  const app = express();

  app.disable("x-powered-by");
  app.use(requestLoggerMiddleware);
  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(express.json());
  app.use(requestContextMiddleware);

  app.use(config.apiBasePath, healthRouter);
  app.use(config.apiBasePath, accountRouter);
  app.use(config.apiBasePath, adminRouter);
  app.use(config.apiBasePath, superAdminRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
