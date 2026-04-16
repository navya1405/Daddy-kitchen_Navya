import { AppError, type AppErrorDetails } from "@/errors/app-error.js";

export class ConflictError extends AppError {
  constructor(
    message = "Resource conflict.",
    details?: AppErrorDetails,
    code = "CONFLICT",
  ) {
    super(message, code, 409, details);
  }
}
