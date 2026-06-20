import { prisma } from "@repo/db";
import { readEnv } from "@repo/config";
import type { Server } from "node:http";

import { ExternalServiceError } from "@/errors/external-service-error.js";
import { logger } from "@/lib/logger.js";
import { headBucket } from "@/lib/s3.js";

type DependencyStatus = "unknown" | "ready" | "failed" | "unconfigured";
type DependencyName = "database" | "mediaStorage" | "cloudFrontSigning";

type DependencyCheck = {
  name: DependencyName;
  required: boolean;
  status: DependencyStatus;
  checkedAt: string | null;
  message: string | null;
};

const DB_WATCHDOG_INTERVAL_MS = 15_000;
const DB_WATCHDOG_FAILURE_THRESHOLD = 3;

const dependencyState: {
  startedAt: string;
  stopping: boolean;
  database: DependencyCheck;
  mediaStorage: DependencyCheck;
  cloudFrontSigning: DependencyCheck;
} = {
  startedAt: new Date().toISOString(),
  stopping: false,
  database: {
    name: "database",
    required: true,
    status: "unknown",
    checkedAt: null,
    message: null,
  },
  mediaStorage: {
    name: "mediaStorage",
    required: false,
    status: "unknown",
    checkedAt: null,
    message: null,
  },
  cloudFrontSigning: {
    name: "cloudFrontSigning",
    required: false,
    status: "unknown",
    checkedAt: null,
    message: null,
  },
};

export async function verifyRequiredDependencies() {
  const database = await probeDatabase();
  await probeOptionalDependencies();

  if (database.status !== "ready") {
    throw new ExternalServiceError(
      "Database connectivity check failed.",
      [{ dependency: "database", message: database.message }],
      "DATABASE_UNAVAILABLE",
    );
  }
}

export async function getDependencySnapshot() {
  await probeDatabase();
  await probeOptionalDependencies();

  return {
    startedAt: dependencyState.startedAt,
    stopping: dependencyState.stopping,
    database: { ...dependencyState.database },
    mediaStorage: { ...dependencyState.mediaStorage },
    cloudFrontSigning: { ...dependencyState.cloudFrontSigning },
  };
}

export async function disconnectDependencies() {
  await prisma.$disconnect();
}

export function markServerStopping() {
  dependencyState.stopping = true;
}

export function logOperationalConfig() {
  const env = readEnv();

  logger.info(
    {
      event: "config.loaded",
      nodeEnv: env.NODE_ENV,
      stage: env.APP_STAGE,
      market: env.APP_MARKET,
      api: {
        port: env.API_PORT,
        basePath: env.API_BASE_PATH,
        publicApiUrl: env.PUBLIC_API_URL,
        publicAppUrl: env.PUBLIC_APP_URL,
      },
      database: summarizeDatabaseUrl(env.DATABASE_URL),
      auth: {
        betterAuthUrl: env.BETTER_AUTH_URL ?? null,
        betterAuthSecretConfigured: Boolean(env.BETTER_AUTH_SECRET),
        jwtAccessSecretConfigured: Boolean(env.JWT_ACCESS_SECRET),
      },
      media: {
        s3BucketConfigured: Boolean(env.AWS_S3_BUCKET),
        s3Region: env.AWS_S3_REGION,
        explicitAwsCredentialsConfigured: Boolean(
          env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY,
        ),
        cdnBaseUrlConfigured: Boolean(env.CDN_BASE_URL),
        cloudFrontSigningConfigured: Boolean(
          env.CF_KEY_PAIR_ID && env.CF_PRIVATE_KEY,
        ),
      },
      notifications: {
        smtpConfigured: Boolean(env.SMTP_HOST && env.SMTP_FROM),
        smtpHost: env.SMTP_HOST ?? null,
        smtpPort: env.SMTP_PORT,
        smtpSecure: env.SMTP_SECURE,
      },
    },
    "config.loaded",
  );
}

export function startDatabaseWatchdog(server: Server) {
  let consecutiveFailures = 0;

  const timer = setInterval(() => {
    void (async () => {
      const database = await probeDatabase();

      if (database.status === "ready") {
        consecutiveFailures = 0;
        return;
      }

      consecutiveFailures += 1;
      logger.error(
        {
          event: "db.watchdog_failed",
          consecutiveFailures,
          threshold: DB_WATCHDOG_FAILURE_THRESHOLD,
          reason: database.message,
        },
        `db.watchdog_failed - ${database.message}`,
      );

      if (consecutiveFailures < DB_WATCHDOG_FAILURE_THRESHOLD) {
        return;
      }

      clearInterval(timer);
      markServerStopping();
      logger.fatal(
        {
          event: "server.terminating",
          reason: "database_unavailable",
          consecutiveFailures,
        },
        "server.terminating",
      );

      server.close((error) => {
        void disconnectDependencies().finally(() => {
          if (error) {
            logger.error(
              { event: "server.close_failed", err: error },
              "server.close_failed",
            );
          }
          process.exit(1);
        });
      });
    })();
  }, DB_WATCHDOG_INTERVAL_MS);

  timer.unref();

  return () => clearInterval(timer);
}

async function probeDatabase() {
  try {
    await prisma.$queryRawUnsafe("SELECT 1");

    dependencyState.database = {
      ...dependencyState.database,
      status: "ready",
      checkedAt: new Date().toISOString(),
      message: null,
    };

    logger.debug({ event: "db.ready" }, "db.ready");
  } catch (error) {
    const failure = summarizeDependencyError(error);

    dependencyState.database = {
      ...dependencyState.database,
      status: "failed",
      checkedAt: new Date().toISOString(),
      message: failure.message,
    };

    logger.error(
      {
        event: "db.failed",
        dependency: "database",
        reason: failure.message,
        code: failure.code,
        database: summarizeDatabaseUrl(readEnv().DATABASE_URL),
      },
      `db.failed - ${failure.message}`,
    );
  }

  return dependencyState.database;
}

async function probeOptionalDependencies() {
  await Promise.all([probeMediaStorage(), probeCloudFrontSigning()]);
}

async function probeMediaStorage() {
  const env = readEnv();

  if (!env.AWS_S3_BUCKET) {
    dependencyState.mediaStorage = {
      ...dependencyState.mediaStorage,
      status: "unconfigured",
      checkedAt: new Date().toISOString(),
      message: "AWS_S3_BUCKET is not configured; media uploads are disabled.",
    };

    return dependencyState.mediaStorage;
  }

  try {
    await headBucket(env.AWS_S3_BUCKET);
    dependencyState.mediaStorage = {
      ...dependencyState.mediaStorage,
      status: "ready",
      checkedAt: new Date().toISOString(),
      message: null,
    };
  } catch (error) {
    const failure = summarizeDependencyError(error);

    dependencyState.mediaStorage = {
      ...dependencyState.mediaStorage,
      status: "failed",
      checkedAt: new Date().toISOString(),
      message: failure.message,
    };

    logger.error(
      {
        event: "media_storage.failed",
        dependency: "mediaStorage",
        reason: failure.message,
        code: failure.code,
        bucket: env.AWS_S3_BUCKET,
        region: env.AWS_S3_REGION,
      },
      `media_storage.failed - ${failure.message}`,
    );
  }

  return dependencyState.mediaStorage;
}

async function probeCloudFrontSigning() {
  const env = readEnv();
  const configured = Boolean(env.CF_KEY_PAIR_ID && env.CF_PRIVATE_KEY);

  dependencyState.cloudFrontSigning = {
    ...dependencyState.cloudFrontSigning,
    status: configured ? "ready" : "unconfigured",
    checkedAt: new Date().toISOString(),
    message: configured
      ? null
      : "CF_KEY_PAIR_ID and CF_PRIVATE_KEY are not configured; private media downloads are disabled.",
  };

  return dependencyState.cloudFrontSigning;
}

function summarizeDatabaseUrl(value: string) {
  try {
    const url = new URL(value);
    return {
      protocol: url.protocol.replace(":", ""),
      host: url.hostname,
      port: url.port || null,
      database: url.pathname.replace(/^\//, "") || null,
    };
  } catch {
    return { parseable: false };
  }
}

function summarizeDependencyError(error: unknown) {
  if (!(error instanceof Error)) {
    return { message: "Unknown dependency failure.", code: null };
  }

  const candidate = error as Error & {
    code?: string;
    meta?: {
      driverAdapterError?: {
        cause?: {
          kind?: string;
          host?: string;
          port?: number;
        };
      };
    };
  };
  const cause = candidate.meta?.driverAdapterError?.cause;

  if (cause?.kind === "DatabaseNotReachable") {
    return {
      message: `Can't reach database server at ${cause.host ?? "unknown"}:${cause.port ?? "unknown"}.`,
      code: candidate.code ?? cause.kind,
    };
  }

  return {
    message: firstUsefulErrorLine(error.message),
    code: candidate.code ?? candidate.name,
  };
}

function firstUsefulErrorLine(message: string) {
  const lines = message
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.at(-1) ?? "Dependency check failed.";
}
