import { AppError, type AppErrorDetails } from "@/errors/app-error.js";

export class NotFoundError extends AppError {
  constructor(
    message = "Resource not found.",
    details?: AppErrorDetails,
    code = "NOT_FOUND",
  ) {
    super(message, code, 404, details);
  }
}
