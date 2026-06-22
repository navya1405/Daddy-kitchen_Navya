import type { AppLogger } from "@/lib/logger.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import type { RequestContext } from "@/middleware/request-context.js";

export type ValidatedRequestData = {
  body?: unknown;
  params?: unknown;
  query?: unknown;
};

declare global {
  namespace Express {
    interface Request {
      id?: string;
      context: RequestContext;
      requestLogger: AppLogger;
      authorization?: AuthorizationContext | null;
      validated: ValidatedRequestData;
    }
  }
}

export {};
