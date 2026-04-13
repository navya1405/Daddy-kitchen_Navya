import type { ProtectedAccountData } from "@repo/shared";

export function getPortalRedirectPath(
  memberships: ProtectedAccountData["memberships"],
) {
  if (memberships.some((membership) => membership.role === "super_admin")) {
    return "/superadmin";
  }

  if (memberships.some((membership) => membership.role === "outlet_admin")) {
    return "/admin";
  }

  return null;
}
