import type { Market, ProtectedAccountData } from "@repo/shared";

import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

export function getCurrentAccount(
  authorization: AuthorizationContext,
  market: Market,
): ProtectedAccountData {
  return {
    message: "Signed-in customer session is active.",
    market,
    user: authorization.user,
    memberships: authorization.memberships.map((membership) => ({
      id: membership.id,
      role: membership.role,
      outletCode: membership.outletCode,
      outletName: membership.outletName,
    })),
  };
}
