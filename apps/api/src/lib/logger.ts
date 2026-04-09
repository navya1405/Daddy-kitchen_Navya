import pino from "pino";

export const logger = pino({
  name: "daddys-kitchen-api",
  level: process.env.LOG_LEVEL ?? "info",
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie"],
    censor: "[REDACTED]",
  },
});
