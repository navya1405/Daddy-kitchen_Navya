import { headers } from "next/headers";

import { getAppRuntimeConfig } from "@repo/config";

/**
 * Next.js UI only needs market/public URLs from env. Local dev often has no DB
 * or JWT in `.env.local`; placeholders satisfy Zod until real secrets are set.
 * Production always uses real `process.env` (no placeholders).
 */
function webEnvSource(): NodeJS.ProcessEnv {
  const env = process.env;
  if (env.NODE_ENV === "production") {
    return env;
  }
  return {
    ...env,
    DATABASE_URL:
      env.DATABASE_URL ??
      "postgresql://127.0.0.1:5432/daddys_kitchen_local_dev_placeholder",
    JWT_ACCESS_SECRET:
      env.JWT_ACCESS_SECRET ??
      "local-dev-only-jwt-access-secret-32-chars-min",
  };
}

export async function getRequestRuntimeConfig() {
  const headerStore = await headers();
  return getAppRuntimeConfig({
    host: headerStore.get("host"),
    envSource: webEnvSource(),
  });
}
