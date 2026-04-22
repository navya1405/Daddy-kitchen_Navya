import { prisma } from "@repo/db";

import { ExternalServiceError } from "@/errors/external-service-error.js";
import { logger } from "@/lib/logger.js";

type DependencyStatus = "unknown" | "ready" | "failed";

type DependencyCheck = {
  name: "database";
  required: true;
  status: DependencyStatus;
  checkedAt: string | null;
  message: string | null;
};

const dependencyState: {
  startedAt: string;
  stopping: boolean;
  database: DependencyCheck;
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
};

export async function verifyRequiredDependencies() {
  const database = await probeDatabase();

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

  return {
    startedAt: dependencyState.startedAt,
    stopping: dependencyState.stopping,
    database: { ...dependencyState.database },
  };
}

export async function disconnectDependencies() {
  await prisma.$disconnect();
}

export function markServerStopping() {
  dependencyState.stopping = true;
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
    dependencyState.database = {
      ...dependencyState.database,
      status: "failed",
      checkedAt: new Date().toISOString(),
      message: error instanceof Error ? error.message : "Unknown DB failure.",
    };

    logger.error({ event: "db.failed", err: error }, "db.failed");
  }

  return dependencyState.database;
}
