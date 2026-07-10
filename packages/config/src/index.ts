import {
  AppStageSchema,
  MarketSchema,
  marketDefaults,
  normalizeMarketInput,
  type AppStage,
  type Market,
} from "@repo/shared";
import { z } from "zod";

const envBoolean = z.preprocess((value) => {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    if (normalized === "true" || normalized === "1") {
      return true;
    }

    if (normalized === "false" || normalized === "0") {
      return false;
    }
  }

  return value;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  LOG_LEVEL: z.string().default("info"),
  APP_STAGE: AppStageSchema.default("development"),
  APP_MARKET: MarketSchema.default("UK"),
  DEFAULT_MARKET: MarketSchema.default("UK"),
  APP_NAME: z.string().default("daddys-kitchen"),
  WEB_PORT: z.coerce.number().default(3000),
  API_PORT: z.coerce.number().default(3001),
  API_BASE_PATH: z.string().default("/api/v1"),
  PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  PUBLIC_API_URL: z.string().url().default("http://localhost:3001"),
  /**
   * Shared secret guarding the web app's on-demand cache revalidation endpoint.
   * The API sends it as `x-revalidate-secret` after public-facing mutations.
   * Optional in dev; required in production to keep the endpoint authenticated.
   */
  REVALIDATE_SECRET: z.string().min(1).optional(),
  /**
   * Base URL the API uses to reach the web app's revalidation endpoint. In the
   * single-host Compose setup set this to the in-network service URL
   * (`http://web:3000`) so the call stays on the Docker network instead of
   * hairpinning out to the public Elastic IP. Falls back to the market
   * `publicUrl` when unset (correct for local dev).
   */
  INTERNAL_WEB_URL: z.string().url().optional(),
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
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.string().url().optional(),
  JWT_ACCESS_SECRET: z.string().min(1, "JWT_ACCESS_SECRET is required"),
  AUTH_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(480),
  KDS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(240),
  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().min(1).optional(),
  RAZORPAY_KEY_ID: z.string().min(1).optional(),
  RAZORPAY_KEY_SECRET: z.string().min(1).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(1).optional(),
  /**
   * Google Maps browser key exposed to the web client for the interactive map,
   * Places autocomplete, and reverse geocoding. Lock it down with HTTP-referrer
   * restrictions + API restrictions (Maps JavaScript, Places New, Geocoding).
   */
  NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY: z.string().min(1).optional(),
  /**
   * Google Maps server key for backend/CI use only (e.g. the availability check
   * script). Never sent to the browser; keep it IP-restricted where possible.
   */
  GOOGLE_MAPS_SERVER_KEY: z.string().min(1).optional(),
  AWS_S3_BUCKET: z.string().min(1).optional(),
  AWS_S3_REGION: z.string().min(1).default("eu-west-2"),
  AWS_ACCESS_KEY_ID: z.string().min(1).optional(),
  AWS_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  CDN_BASE_URL: z.string().url().optional(),
  CF_KEY_PAIR_ID: z.string().min(1).optional(),
  CF_PRIVATE_KEY: z.string().min(1).optional(),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: envBoolean.default(false),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASS: z.string().min(1).optional(),
  SMTP_FROM: z.string().min(1).optional(),
  SMTP_REPLY_TO: z.string().min(1).optional(),
  UK_SOFT_DELETE_PURGE_DAYS: z.coerce.number().int().positive().default(90),
  IN_SOFT_DELETE_PURGE_DAYS: z.coerce.number().int().positive().default(90),
  UK_USER_ANONYMIZE_DAYS: z.coerce.number().int().positive().default(30),
  IN_USER_ANONYMIZE_DAYS: z.coerce.number().int().positive().default(30),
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
  notifications: {
    email: {
      configured: boolean;
      host: string | null;
      port: number;
      secure: boolean;
      from: string | null;
      replyTo: string | null;
    };
  };
  env: ParsedEnv;
};

export type SoftDeleteRetentionPolicy = {
  market: Market;
  purgeAfterDays: number;
  anonymizeAfterDays: number;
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
  envOverride?: ParsedEnv,
): Market {
  const env = envOverride ?? readEnv();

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

export function resolveSoftDeleteRetentionPolicy(
  market: Market,
  env: ParsedEnv = readEnv(),
): SoftDeleteRetentionPolicy {
  return {
    market,
    purgeAfterDays:
      market === "UK"
        ? env.UK_SOFT_DELETE_PURGE_DAYS
        : env.IN_SOFT_DELETE_PURGE_DAYS,
    anonymizeAfterDays:
      market === "UK" ? env.UK_USER_ANONYMIZE_DAYS : env.IN_USER_ANONYMIZE_DAYS,
  };
}

export function getAppRuntimeConfig(options?: {
  host?: string | null;
  market?: Market | string | null;
  /** When set (e.g. Next.js with merged dev defaults), used instead of `process.env` for this call. */
  envSource?: NodeJS.ProcessEnv;
}): AppRuntimeConfig {
  const env = readEnv(options?.envSource ?? process.env);
  const overrideMarket =
    typeof options?.market === "string"
      ? normalizeMarketInput(options.market)
      : (options?.market ?? null);
  const market =
    overrideMarket ??
    resolveMarketFromHost(options?.host ?? null, env.APP_MARKET, env);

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
    notifications: {
      email: {
        configured: Boolean(env.SMTP_HOST && env.SMTP_FROM),
        host: env.SMTP_HOST ?? null,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        from: env.SMTP_FROM ?? null,
        replyTo: env.SMTP_REPLY_TO ?? null,
      },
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
