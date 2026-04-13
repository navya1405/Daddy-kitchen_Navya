import { readEnv } from "@repo/config";

import { createApp } from "./app.js";
import { logger } from "./lib/logger.js";

const env = readEnv();
const app = createApp();

async function startServer() {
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
