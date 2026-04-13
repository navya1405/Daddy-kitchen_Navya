import cors from "cors";
import express, { type Express } from "express";
import { pinoHttp } from "pino-http";

import { readEnv } from "@repo/config";

import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { requestContextMiddleware } from "./middleware/request-context.js";
import { protectedRouter } from "./modules/protected.routes.js";
import { logger } from "./lib/logger.js";
import { healthRouter } from "./modules/health.routes.js";
import { adminRouter } from "./modules/admin.routes.js";
import { superAdminRouter } from "./modules/superadmin.routes.js";

const env = readEnv();

function collectCorsOrigins() {
  return Array.from(
    new Set(
      [
        env.PUBLIC_APP_URL,
        env.UK_PUBLIC_URL,
        env.IN_PUBLIC_URL,
        env.BETTER_AUTH_URL,
      ].filter((value): value is string => Boolean(value)),
    ),
  );
}

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    pinoHttp({
      logger,
      genReqId: () => crypto.randomUUID(),
    }),
  );
  app.use(cors({ origin: collectCorsOrigins(), credentials: true }));
  app.use(express.json());
  app.use(requestContextMiddleware);

  app.use(env.API_BASE_PATH, healthRouter);
  app.use(env.API_BASE_PATH, protectedRouter);
  app.use(env.API_BASE_PATH, adminRouter);
  app.use(env.API_BASE_PATH,superAdminRouter)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
