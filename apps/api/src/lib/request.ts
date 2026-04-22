import type { Market } from "@repo/db";
import type { Request } from "express";

import { AuthenticationError } from "@/errors/auth-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

export function readRequestMarket(request: Request): Market {
  return request.context.market.market as Market;
}

export function requireAuthorization(
  request: Request,
): AuthorizationContext {
  if (!request.authorization) {
    throw new AuthenticationError("Sign in required.");
  }

  return request.authorization;
}

export function requireValidatedBody<T>(request: Request): T {
  return requireValidatedField<T>(request, "body");
}

export function requireValidatedParams<T>(request: Request): T {
  return requireValidatedField<T>(request, "params");
}

export function requireValidatedQuery<T>(request: Request): T {
  return requireValidatedField<T>(request, "query");
}

function requireValidatedField<T>(
  request: Request,
  key: keyof Request["validated"],
): T {
  const value = request.validated[key];

  if (value === undefined) {
    throw new Error(`Validated request ${key} is missing.`);
  }

  return value as T;
}
