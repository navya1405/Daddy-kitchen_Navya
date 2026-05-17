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

  if (memberships.some((membership) => membership.role === "kitchen_staff")) {
    return "/kds";
  }

  if (memberships.some((membership) => membership.role === "counter_staff")) {
    return "/counter";
  }

  return null;
}
