import {
  AppStageSchema,
  MarketSchema,
  marketDefaults,
  normalizeMarketInput,
  type AppStage,
  type Market,
} from "@repo/shared";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  APP_STAGE: AppStageSchema.default("development"),
  APP_MARKET: MarketSchema.default("UK"),
  DEFAULT_MARKET: MarketSchema.default("UK"),
  APP_NAME: z.string().default("daddys-kitchen"),
  WEB_PORT: z.coerce.number().default(3000),
  API_PORT: z.coerce.number().default(3001),
  API_BASE_PATH: z.string().default("/api/v1"),
  PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  PUBLIC_API_URL: z.string().url().default("http://localhost:3001"),
  UK_PUBLIC_DOMAIN: z.string().default("uk.daddyskitchen.localhost"),
  IN_PUBLIC_DOMAIN: z.string().default("in.daddyskitchen.localhost"),
  UK_PUBLIC_URL: z
    .string()
    .url()
    .default("http://uk.daddyskitchen.localhost:3000"),
  IN_PUBLIC_URL: z
    .string()
    .url()
    .default("http://in.daddyskitchen.localhost:3000"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_ACCESS_SECRET: z.string().min(1, "JWT_ACCESS_SECRET is required"),
  JWT_REFRESH_SECRET: z.string().min(1, "JWT_REFRESH_SECRET is required"),
  AUTH_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(480),
  KDS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(240),
  GOOGLE_MAPS_API_KEY: z.string().default(""),
  STRIPE_SECRET_KEY: z.string().default(""),
  STRIPE_WEBHOOK_SECRET: z.string().default(""),
  RAZORPAY_KEY_ID: z.string().default(""),
  RAZORPAY_KEY_SECRET: z.string().default(""),
  TWILIO_ACCOUNT_SID: z.string().default(""),
  TWILIO_AUTH_TOKEN: z.string().default(""),
  SENDGRID_API_KEY: z.string().default(""),
  S3_BUCKET: z.string().default(""),
  AWS_REGION: z.string().default(""),
});

export type ParsedEnv = z.infer<typeof envSchema>;

export type MarketRuntimeConfig = {
  market: Market;
  currency: string;
  taxMode: "VAT" | "GST";
  paymentProvider: "stripe" | "razorpay";
  addressCodeMode: "postcode" | "pincode";
  locale: string;
  timezone: string;
  publicDomain: string;
  publicUrl: string;
};

export type AppRuntimeConfig = {
  appName: string;
  stage: AppStage;
  nodeEnv: ParsedEnv["NODE_ENV"];
  webPort: number;
  apiPort: number;
  apiBasePath: string;
  publicAppUrl: string;
  publicApiUrl: string;
  market: MarketRuntimeConfig;
  auth: {
    tokenTtlMinutes: number;
    kdsTokenTtlMinutes: number;
  };
  env: ParsedEnv;
};

let cachedEnv: ParsedEnv | null = null;

export function readEnv(source: NodeJS.ProcessEnv = process.env): ParsedEnv {
  if (cachedEnv && source === process.env) {
    return cachedEnv;
  }

  const parsed = envSchema.parse(source);

  if (source === process.env) {
    cachedEnv = parsed;
  }

  return parsed;
}

export function resolveMarketFromHost(
  host?: string | null,
  fallbackMarket?: Market,
): Market {
  const env = readEnv();

  if (!host) {
    return fallbackMarket ?? env.DEFAULT_MARKET;
  }

  const normalizedHost = host.toLowerCase().split(":")[0] ?? "";

  const ukDomain = env.UK_PUBLIC_DOMAIN.toLowerCase();
  const inDomain = env.IN_PUBLIC_DOMAIN.toLowerCase();

  if (normalizedHost === ukDomain || normalizedHost.endsWith(`.${ukDomain}`)) {
    return "UK";
  }

  if (normalizedHost === inDomain || normalizedHost.endsWith(`.${inDomain}`)) {
    return "IN";
  }

  const labels = normalizedHost.split(".");

  for (const label of labels) {
    if (label === "uk" || label.startsWith("uk-") || label.endsWith("-uk")) {
      return "UK";
    }

    if (label === "in" || label.startsWith("in-") || label.endsWith("-in")) {
      return "IN";
    }
  }

  return fallbackMarket ?? env.DEFAULT_MARKET;
}

export function resolveMarketRuntimeConfig(
  market: Market,
  env: ParsedEnv,
): MarketRuntimeConfig {
  const defaults = marketDefaults[market];

  return {
    market,
    currency: defaults.currency,
    taxMode: defaults.taxMode,
    paymentProvider: defaults.paymentProvider,
    addressCodeMode: defaults.addressCodeMode,
    locale: defaults.locale,
    timezone: defaults.timezone,
    publicDomain: market === "UK" ? env.UK_PUBLIC_DOMAIN : env.IN_PUBLIC_DOMAIN,
    publicUrl: market === "UK" ? env.UK_PUBLIC_URL : env.IN_PUBLIC_URL,
  };
}

export function getAppRuntimeConfig(options?: {
  host?: string | null;
  market?: Market | string | null;
}): AppRuntimeConfig {
  const env = readEnv();
  const overrideMarket =
    typeof options?.market === "string"
      ? normalizeMarketInput(options.market)
      : (options?.market ?? null);
  const market =
    overrideMarket ??
    resolveMarketFromHost(options?.host ?? null, env.APP_MARKET);

  return {
    appName: env.APP_NAME,
    stage: env.APP_STAGE,
    nodeEnv: env.NODE_ENV,
    webPort: env.WEB_PORT,
    apiPort: env.API_PORT,
    apiBasePath: env.API_BASE_PATH,
    publicAppUrl: env.PUBLIC_APP_URL,
    publicApiUrl: env.PUBLIC_API_URL,
    market: resolveMarketRuntimeConfig(market, env),
    auth: {
      tokenTtlMinutes: env.AUTH_TOKEN_TTL_MINUTES,
      kdsTokenTtlMinutes: env.KDS_TOKEN_TTL_MINUTES,
    },
    env,
  };
}

export function createMarketHeaders(
  host?: string | null,
): Record<string, string> {
  const market = resolveMarketFromHost(host ?? null);
  return {
    "x-dk-market": market,
  };
}

export function getEnvFileName(
  stage: AppStage,
  market: Lowercase<Market>,
): string {
  return `.env.${stage}.${market}`;
}
