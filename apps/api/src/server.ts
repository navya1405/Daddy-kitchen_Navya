import { createApp } from "@/app.js";
import { startServer as startHttpServer } from "@/bootstrap/start.js";
import { readApiConfig } from "@/config/api-config.js";
import { logger } from "@/lib/logger.js";
import { registerShutdownHandlers } from "@/bootstrap/shutdown.js";

async function startServer() {
  const config = readApiConfig();
  const app = createApp();
  const server = await startHttpServer(app, config);

  registerShutdownHandlers(server);
}

void startServer().catch((error) => {
  const config = readApiConfig();
  logger.error(
    {
      event: "server.start_failed",
      port: config.apiPort,
      err: error,
    },
    "server.start_failed",
  );
  process.exit(1);
});
