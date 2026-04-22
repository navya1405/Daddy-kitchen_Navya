import { getAppRuntimeConfig, readEnv } from "@repo/config";

export type ApiConfig = ReturnType<typeof readApiConfig>;

export function readApiConfig() {
  const env = readEnv();

  return {
    appName: env.APP_NAME,
    apiPort: env.API_PORT,
    apiBasePath: env.API_BASE_PATH,
    nodeEnv: env.NODE_ENV,
    runtime: getAppRuntimeConfig(),
    corsOrigins: Array.from(
      new Set(
        [
          env.PUBLIC_APP_URL,
          env.UK_PUBLIC_URL,
          env.IN_PUBLIC_URL,
          env.BETTER_AUTH_URL,
        ].filter((value): value is string => Boolean(value)),
      ),
    ),
  };
}
