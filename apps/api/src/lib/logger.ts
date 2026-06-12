import { createRequire } from "node:module";

import pino, { type Logger, type LoggerOptions } from "pino";

import { readEnv } from "@repo/config";

const env = readEnv();
const require = createRequire(import.meta.url);

function hasPinoPretty() {
  try {
    require.resolve("pino-pretty");
    return true;
  } catch {
    return false;
  }
}

function createLoggerOptions(): LoggerOptions {
  return {
    name: "daddys-kitchen-api",
    level: env.LOG_LEVEL,
    base: {
      service: "api",
      stage: env.APP_STAGE,
      market: env.APP_MARKET,
    },
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "headers.authorization",
        "headers.cookie",
      ],
      censor: "[REDACTED]",
    },
  };
}

function createTransport() {
  if (!shouldUsePrettyLogs() || !hasPinoPretty()) {
    return undefined;
  }

  return pino.transport({
    target: "pino-pretty",
    options: {
      colorize: true,
      singleLine: false,
      hideObject: true,
      translateTime: "HH:MM:ss",
      ignore:
        "pid,hostname,service,stage,market,name,requestId,method,route,statusCode,durationMs,event,reason",
      messageFormat: "{msg}",
    },
  });
}

function shouldUsePrettyLogs() {
  if (process.env.API_LOG_FORMAT === "json") {
    return false;
  }

  if (process.env.API_LOG_FORMAT === "pretty") {
    return true;
  }

  return env.NODE_ENV === "development" || env.APP_STAGE === "development";
}

export type AppLogger = Logger;

export const logger = pino(createLoggerOptions(), createTransport());

export function createRequestLogger(
  bindings: Record<string, string | number | boolean | null | undefined>,
): AppLogger {
  return logger.child(bindings);
}
