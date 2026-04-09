import cors from "cors";
import express, { type Express } from "express";
import { pinoHttp } from "pino-http";

import { readEnv } from "@repo/config";

import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { requestContextMiddleware } from "./middleware/request-context.js";
import { logger } from "./lib/logger.js";
import { adminRouter } from "./modules/admin.routes.js";
import { healthRouter } from "./modules/health.routes.js";
import { kdsRouter } from "./modules/kds.routes.js";
import { publicRouter } from "./modules/public.routes.js";

const env = readEnv();

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    pinoHttp({
      logger,
      genReqId: () => crypto.randomUUID(),
    }),
  );
  app.use(cors({ origin: env.PUBLIC_APP_URL, credentials: true }));
  app.use(express.json());
  app.use(requestContextMiddleware);

  app.use(env.API_BASE_PATH, healthRouter);
  app.use(env.API_BASE_PATH, publicRouter);
  app.use(env.API_BASE_PATH, adminRouter);
  app.use(env.API_BASE_PATH, kdsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
