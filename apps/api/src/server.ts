import { readEnv } from "@repo/config";
import { prisma } from "@repo/db";

import { createApp } from "./app.js";
import { logger } from "./lib/logger.js";

const env = readEnv();
const app = createApp();

async function startServer() {
  try {
    await prisma.$connect();
    logger.info(
      {
        stage: env.APP_STAGE,
        market: env.APP_MARKET,
      },
      "Database connection established",
    );
  } catch (error) {
    logger.error(
      {
        err: error,
        stage: env.APP_STAGE,
        market: env.APP_MARKET,
      },
      "Database connection failed",
    );
    process.exit(1);
  }

  app.listen(env.API_PORT, () => {
    logger.info(
      {
        port: env.API_PORT,
        stage: env.APP_STAGE,
        market: env.APP_MARKET,
      },
      "API server started",
    );
  });
}

void startServer();
