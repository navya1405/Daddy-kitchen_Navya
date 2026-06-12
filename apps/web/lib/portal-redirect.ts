import type { MembershipRole } from "@repo/db";

export function getPortalRedirectPath(
  memberships: Array<{ role: MembershipRole }>,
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

  if (memberships.some((membership) => membership.role === "delivery_staff")) {
    return "/delivery";
  }

  return null;
}
