import { createApiSuccess } from "@repo/shared";
import type { Response } from "express";

export function sendSuccess<T>(
  response: Response,
  data: T,
  options?: {
    statusCode?: number;
    meta?: Record<string, unknown>;
  },
) {
  const statusCode = options?.statusCode ?? 200;
  return response.status(statusCode).json(createApiSuccess(data, options?.meta));
}
