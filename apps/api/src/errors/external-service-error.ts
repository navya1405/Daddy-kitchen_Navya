import { AppError, type AppErrorDetails } from "@/errors/app-error.js";

export class ExternalServiceError extends AppError {
  constructor(
    message = "Required service is unavailable.",
    details?: AppErrorDetails,
    code = "EXTERNAL_SERVICE_ERROR",
  ) {
    super(message, code, 503, details);
  }
}
