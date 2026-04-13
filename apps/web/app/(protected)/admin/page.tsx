import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { readAdminAuthState } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { protectedAdminDataSchema } from "@repo/shared";

export default async function AdminPage() {
  const requestHeaders = await headers();
  const runtime = await getRequestRuntimeConfig();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session) {
    redirect("/login");
  }

  const adminState = await readAdminAuthState(
    session.user.id,
    runtime.market.market,
  );

  if (!adminState) {
    redirect("/login");
  }

  const protectedResponse = adminState.hasAdminAccess
    ? await fetchAuthorizedApi({
        path: "/admin/dashboard",
        schema: protectedAdminDataSchema,
      })
    : null;

  return (
    <AdminDashboard
      initialAuthState={adminState}
      protectedData={
        protectedResponse?.status === "ok" ? protectedResponse.data : null
      }
      runtime={{
        market: runtime.market.market,
        currency: runtime.market.currency,
        taxMode: runtime.market.taxMode,
        paymentProvider: runtime.market.paymentProvider,
      }}
      protectedErrorMessage={
        protectedResponse && protectedResponse.status !== "ok"
          ? protectedResponse.message
          : null
      }
    />
  );
}
