import type { Market, ProtectedAccountData } from "@repo/shared";

import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { eraseUserPersonalData } from "@/modules/retention/soft-delete-retention.js";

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

export function eraseCurrentAccount(authorization: AuthorizationContext) {
  return eraseUserPersonalData(authorization.user.id);
}
