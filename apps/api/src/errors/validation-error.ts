import type { ZodError } from "zod";

import { AppError, type AppErrorDetails } from "@/errors/app-error.js";

export class ValidationError extends AppError {
  constructor(
    message = "Request validation failed.",
    details?: AppErrorDetails,
    code = "VALIDATION_ERROR",
  ) {
    super(message, code, 422, details);
  }

  static fromZodError(error: ZodError) {
    return new ValidationError(
      "Request validation failed.",
      error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
        code: issue.code,
      })),
    );
  }
}
