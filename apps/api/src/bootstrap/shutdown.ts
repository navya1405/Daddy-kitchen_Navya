import type { Server } from "node:http";

import {
  disconnectDependencies,
  markServerStopping,
} from "@/bootstrap/dependencies.js";
import { logger } from "@/lib/logger.js";

const shutdownSignals = ["SIGINT", "SIGTERM"] as const;

export function registerShutdownHandlers(server: Server) {
  let shuttingDown = false;

  const shutdown = async (signal: (typeof shutdownSignals)[number]) => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    markServerStopping();

    logger.info({ event: "server.stopping", signal }, "server.stopping");

    try {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });

      await disconnectDependencies();

      logger.info({ event: "server.stopped", signal }, "server.stopped");
      process.exit(0);
    } catch (error) {
      logger.error(
        {
          event: "server.stop_failed",
          signal,
          err: error,
        },
        "server.stop_failed",
      );
      process.exit(1);
    }
  };

  for (const signal of shutdownSignals) {
    process.once(signal, () => {
      void shutdown(signal);
    });
  }
}
