import type { MembershipRole } from "@repo/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  KDS_COUNTER_PATH,
  KDS_KITCHEN_INCOMING,
} from "@/components/kds/kds-routes";
import { readAdminAuthState } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type KdsMembershipRole = Extract<
  MembershipRole,
  "kitchen_staff" | "counter_staff"
>;

async function readKdsMemberships() {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session) {
    redirect("/login");
  }

  const runtime = await getRequestRuntimeConfig();
  const authState = await readAdminAuthState(
    session.user.id,
    runtime.market.market,
  );

  return authState?.memberships ?? [];
}

export async function requireKdsMembership(role: KdsMembershipRole) {
  const memberships = await readKdsMemberships();

  if (!memberships.some((membership) => membership.role === role)) {
    redirect("/account");
  }
}

export async function redirectToKdsMembershipHome() {
  const memberships = await readKdsMemberships();

  if (memberships.some((membership) => membership.role === "kitchen_staff")) {
    redirect(KDS_KITCHEN_INCOMING);
  }

  if (memberships.some((membership) => membership.role === "counter_staff")) {
    redirect(KDS_COUNTER_PATH);
  }

  redirect("/account");
}
