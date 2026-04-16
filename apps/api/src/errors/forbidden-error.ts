import { AppError, type AppErrorDetails } from "@/errors/app-error.js";

export class ForbiddenError extends AppError {
  constructor(
    message = "Forbidden.",
    details?: AppErrorDetails,
    code = "FORBIDDEN",
  ) {
    super(message, code, 403, details);
  }
}
