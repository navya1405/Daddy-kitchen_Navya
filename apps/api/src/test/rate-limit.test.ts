import type { Request } from "express";
import { describe, expect, it } from "vitest";

import {
  apiRateLimitTiers,
  readApiRateLimitTier,
} from "@/middleware/rate-limit.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { createAuthorizationContext } from "@/test/fixtures.js";

function requestWithAuthorization(
  authorization?: AuthorizationContext | null,
): Request {
  return { authorization } as Request;
}

describe("API rate limit tiers", () => {
  it("uses the anonymous tier before a user is signed in", () => {
    expect(readApiRateLimitTier(requestWithAuthorization(null))).toBe(
      "anonymous",
    );
    expect(apiRateLimitTiers.anonymous.limit).toBe(300);
  });

  it("uses a larger tier for signed-in users without staff roles", () => {
    const authorization = createAuthorizationContext({
      memberships: [],
      accessibleOutlets: [],
      hasAdminAccess: false,
      hasSuperAdminAccess: false,
      isGlobalSuperAdmin: false,
    });

    expect(readApiRateLimitTier(requestWithAuthorization(authorization))).toBe(
      "signedIn",
    );
    expect(apiRateLimitTiers.signedIn.limit).toBeGreaterThan(
      apiRateLimitTiers.anonymous.limit,
    );
  });

  it("uses the highest tier for users with assigned roles", () => {
    const authorization = createAuthorizationContext();

    expect(readApiRateLimitTier(requestWithAuthorization(authorization))).toBe(
      "staff",
    );
    expect(apiRateLimitTiers.staff.limit).toBeGreaterThan(
      apiRateLimitTiers.signedIn.limit,
    );
  });
});
