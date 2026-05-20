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
  const startupError = summarizeStartupError(error);

  logger.error(
    {
      event: "server.start_failed",
      port: config.apiPort,
      reason: startupError.message,
      code: startupError.code,
      details: startupError.details,
      err: startupError.operational ? undefined : error,
    },
    `server.start_failed - ${startupError.message}`,
  );
  process.exit(1);
});

function summarizeStartupError(error: unknown) {
  if (!(error instanceof Error)) {
    return {
      operational: false,
      message: "Unknown startup failure.",
      code: null,
      details: undefined,
    };
  }

  const candidate = error as Error & {
    code?: string;
    details?: unknown;
    isOperational?: boolean;
  };

  return {
    operational: candidate.isOperational === true,
    message: error.message,
    code: candidate.code ?? error.name,
    details: candidate.details,
  };
}
