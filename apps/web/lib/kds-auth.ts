import type { MembershipRole } from "@repo/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { readAdminAuthStateSafely } from "@/lib/admin-auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

type KdsMembershipRole = Extract<
  MembershipRole,
  "kitchen_staff" | "counter_staff" | "delivery_staff"
>;

export type KdsSessionOutlet = {
  code: string;
  name: string;
  city: string | null;
};

export type KdsSession = {
  userName: string;
  outlet: KdsSessionOutlet | null;
};

async function readKdsMemberships() {
  const requestHeaders = await headers();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return sessionResult;
  }

  const session = sessionResult.session;

  if (!session) {
    redirect("/login");
  }

  const runtime = await getRequestRuntimeConfig();
  const authStateResult = await readAdminAuthStateSafely(
    session.user.id,
    runtime.market.market,
  );

  if (authStateResult.status === "unavailable") {
    return authStateResult;
  }

  return {
    status: "ok" as const,
    userName: authStateResult.authState?.user.name ?? "",
    memberships: authStateResult.authState?.memberships ?? [],
  };
}

export async function requireKdsMembership(role: KdsMembershipRole) {
  const result = await readKdsMemberships();

  if (result.status === "unavailable") {
    return result;
  }

  const memberships = result.memberships;
  const roleMemberships = memberships.filter(
    (membership) => membership.role === role,
  );

  if (roleMemberships.length === 0) {
    redirect("/account");
  }

  // KDS staff are assigned to a single outlet via their membership, so we
  // derive the outlet from the session instead of asking them to pick one.
  const assigned = roleMemberships.find((membership) => membership.outletCode);
  const outlet: KdsSessionOutlet | null = assigned?.outletCode
    ? {
        code: assigned.outletCode,
        name: assigned.outletName ?? assigned.outletCode,
        city: assigned.outletCity,
      }
    : null;

  return {
    status: "ok" as const,
    session: { userName: result.userName, outlet } satisfies KdsSession,
  };
}

export async function redirectToKdsMembershipHome() {
  const result = await readKdsMemberships();

  if (result.status === "unavailable") {
    throw new Error(result.message);
  }

  const memberships = result.memberships;

  if (memberships.some((membership) => membership.role === "kitchen_staff")) {
    redirect("/kds/incoming");
  }

  if (memberships.some((membership) => membership.role === "counter_staff")) {
    redirect("/counter");
  }

  if (memberships.some((membership) => membership.role === "delivery_staff")) {
    redirect("/delivery");
  }

  redirect("/account");
}
