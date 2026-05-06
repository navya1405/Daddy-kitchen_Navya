import http from "node:http";

import type { Express } from "express";

import { verifyRequiredDependencies } from "@/bootstrap/dependencies.js";
import type { ApiConfig } from "@/config/api-config.js";
import { logger } from "@/lib/logger.js";
import { runStaleMediaCleanupJob } from "@/modules/admin/media/media-cleanup.js";
import { runSoftDeleteRetentionJob } from "@/modules/retention/soft-delete-retention.js";

export async function startServer(app: Express, config: ApiConfig) {
  await verifyRequiredDependencies();

  const server = http.createServer(app);

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(config.apiPort, () => {
      resolve();
    });
  });

  logger.info(
    {
      event: "server.started",
      port: config.apiPort,
      stage: config.runtime.stage,
      market: config.runtime.market.market,
    },
    "server.started",
  );

  runStaleMediaCleanupJob();

  if (config.nodeEnv !== "test") {
    runSoftDeleteRetentionJob(config.runtime.market.market);
  }

  return server;
}
