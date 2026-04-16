import { AppError, type AppErrorDetails } from "@/errors/app-error.js";

export class AuthenticationError extends AppError {
  constructor(
    message = "Sign in required.",
    details?: AppErrorDetails,
    code = "UNAUTHENTICATED",
  ) {
    super(message, code, 401, details);
  }
}
