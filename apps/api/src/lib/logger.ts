import pino from "pino";

import { readEnv } from "@repo/config";

const env = readEnv();

export const logger = pino({
  name: "daddys-kitchen-api",
  level: env.LOG_LEVEL,
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie"],
    censor: "[REDACTED]",
  },
});
