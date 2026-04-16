import type { Market, ProtectedAdminData } from "@repo/shared";

import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

export function getAdminPing(
  authorization: AuthorizationContext,
  market: Market,
) {
  return {
    message: "Admin route works",
    market,
    userId: authorization.user.id,
  };
}

export function getAdminDashboard(
  authorization: AuthorizationContext,
  market: Market,
): ProtectedAdminData {
  return {
    message: "Admin authorization passed. Dummy admin data is ready.",
    market,
    role: authorization.hasSuperAdminAccess ? "super_admin" : "outlet_admin",
    user: authorization.user,
    accessibleOutlets: authorization.accessibleOutlets,
    permissions: [
      "menu:read",
      "orders:read",
      "outlets:read",
      authorization.hasSuperAdminAccess ? "market:manage" : "outlet:manage",
    ],
  };
}
