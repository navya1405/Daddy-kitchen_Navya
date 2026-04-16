import { createApiError } from "@repo/shared";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

import { AppError } from "@/errors/app-error.js";
import { ConflictError } from "@/errors/conflict-error.js";
import { ExternalServiceError } from "@/errors/external-service-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import { logger } from "@/lib/logger.js";

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  void _next;

  if (err instanceof ZodError) {
    err = ValidationError.fromZodError(err);
  }

  const appError = normalizeError(err);

  if (appError) {
    res.status(appError.statusCode).json(
      createApiError(appError.code, appError.message, appError.details),
    );
    return;
  }

  const requestLogger = req.requestLogger ?? logger;
  requestLogger.error(
    {
      event: "request.failed",
      requestId: req.context?.requestId,
      market: req.context?.market.market,
      path: req.originalUrl,
      method: req.method,
      err,
    },
    "request.failed",
  );

  res
    .status(500)
    .json(
      createApiError("INTERNAL_SERVER_ERROR", "Unexpected server error."),
    );
}

function normalizeError(error: unknown): AppError | null {
  if (error instanceof AppError) {
    return error;
  }

  const prismaError = asPrismaError(error);

  if (prismaError) {
    return normalizePrismaError(prismaError);
  }

  return null;
}

type PrismaErrorCandidate = Error & {
  name?: string;
  code?: string;
  meta?: Record<string, unknown>;
};

function normalizePrismaError(error: PrismaErrorCandidate): AppError | null {
  switch (error.name) {
    case "PrismaClientKnownRequestError":
      return normalizePrismaKnownRequestError(error);
    case "PrismaClientValidationError":
      return new ValidationError(
        "Database query validation failed.",
        [{ type: error.name }],
        "DATABASE_VALIDATION_ERROR",
      );
    case "PrismaClientInitializationError":
      return new ExternalServiceError(
        "Database connection is unavailable.",
        [{ type: error.name }],
        "DATABASE_UNAVAILABLE",
      );
    case "PrismaClientRustPanicError":
      return new ExternalServiceError(
        "Database engine failed while processing the request.",
        [{ type: error.name }],
        "DATABASE_ENGINE_ERROR",
      );
    case "PrismaClientUnknownRequestError":
      return new ExternalServiceError(
        "Unexpected database request failure.",
        [{ type: error.name }],
        "DATABASE_REQUEST_ERROR",
      );
    default:
      return null;
  }
}

function normalizePrismaKnownRequestError(
  error: PrismaErrorCandidate,
): AppError | null {
  if (typeof error.code !== "string") {
    return null;
  }

  const target = getPrismaErrorTarget(error.meta);

  switch (error.code) {
    case "P2000":
    case "P2005":
    case "P2006":
    case "P2007":
    case "P2008":
    case "P2009":
    case "P2010":
    case "P2011":
    case "P2012":
    case "P2013":
    case "P2016":
    case "P2019":
      return new ValidationError("Database query validation failed.", [
        { code: error.code, target },
      ]);
    case "P2001":
    case "P2015":
    case "P2018":
    case "P2025":
      return new NotFoundError("Requested resource was not found.", [
        { code: error.code, target },
      ]);
    case "P2002":
      return new ConflictError("Unique constraint violation.", [
        { code: error.code, target },
      ]);
    case "P2003":
    case "P2004":
    case "P2014":
      return new ConflictError("Database constraint violation.", [
        { code: error.code, target },
      ]);
    case "P2021":
    case "P2022":
      return new ExternalServiceError(
        "Database schema is not ready for this request.",
        [{ code: error.code, target }],
        "DATABASE_SCHEMA_ERROR",
      );
    case "P2024":
    case "P2037":
      return new ExternalServiceError(
        "Database connection pool is exhausted.",
        [{ code: error.code }],
        "DATABASE_UNAVAILABLE",
      );
    default:
      return null;
  }
}

function getPrismaErrorTarget(meta?: Record<string, unknown>) {
  const target = meta?.target;

  if (Array.isArray(target)) {
    return target.join(", ");
  }

  if (typeof target === "string" && target.length > 0) {
    return target;
  }

  if (typeof meta?.field_name === "string" && meta.field_name.length > 0) {
    return meta.field_name;
  }

  if (typeof meta?.modelName === "string" && meta.modelName.length > 0) {
    return meta.modelName;
  }

  return "database";
}

// Prisma errors can cross package boundaries after bundling, so duck-typing
// on the standard Prisma error shape is safer than relying on `instanceof`.
function asPrismaError(error: unknown): PrismaErrorCandidate | null {
  if (!(error instanceof Error)) {
    return null;
  }

  const candidate = error as PrismaErrorCandidate;

  if (
    typeof candidate.name !== "string" ||
    !candidate.name.startsWith("PrismaClient")
  ) {
    return null;
  }

  return candidate;
}
