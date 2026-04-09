import { createApiError } from "@repo/shared";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json(createApiError("NOT_FOUND", "Route not found."));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  void _next;

  if (err instanceof ZodError) {
    res.status(422).json(
      createApiError(
        "VALIDATION_ERROR",
        "Request validation failed.",
        err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      ),
    );
    return;
  }

  const message =
    err instanceof Error ? err.message : "Unexpected server error.";
  res.status(500).json(createApiError("INTERNAL_SERVER_ERROR", message));
}
