import { createApiError } from "@repo/shared";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import type { Request } from "express";

const healthCheckPaths = new Set(["/livez", "/readyz", "/health"]);

export const apiRateLimitTiers = {
  anonymous: { limit: 300 },
  signedIn: { limit: 600 },
  staff: { limit: 3000 },
} as const;

export type ApiRateLimitTier = keyof typeof apiRateLimitTiers;

export function readApiRateLimitTier(request: Request): ApiRateLimitTier {
  const authorization = request.authorization;

  if (!authorization) {
    return "anonymous";
  }

  if (authorization.memberships.length > 0) {
    return "staff";
  }

  return "signedIn";
}

function readApiRateLimitKey(request: Request) {
  if (request.authorization) {
    return `user:${request.authorization.user.id}`;
  }

  const ip = request.ip ?? request.socket.remoteAddress;
  return ip ? `ip:${ipKeyGenerator(ip)}` : "ip:unknown";
}

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: (request) => apiRateLimitTiers[readApiRateLimitTier(request)].limit,
  keyGenerator: readApiRateLimitKey,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (request) => healthCheckPaths.has(request.path),
  handler: (_request, response, _next, options) => {
    response
      .status(options.statusCode)
      .json(
        createApiError(
          "RATE_LIMITED",
          "Too many requests. Please try again later.",
        ),
      );
  },
});
