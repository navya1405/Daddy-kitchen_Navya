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
    memberships: authStateResult.authState?.memberships ?? [],
  };
}

export async function requireKdsMembership(role: KdsMembershipRole) {
  const result = await readKdsMemberships();

  if (result.status === "unavailable") {
    return result;
  }

  const memberships = result.memberships;

  if (!memberships.some((membership) => membership.role === role)) {
    redirect("/account");
  }

  return { status: "ok" as const };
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
