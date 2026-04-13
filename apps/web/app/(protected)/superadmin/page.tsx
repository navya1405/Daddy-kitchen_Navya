import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { SuperadminDashboard } from "@/components/superadmin/superadmin-dashboard";
import { readAdminAuthState } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { protectedSuperAdminDataSchema } from "@repo/shared";

export default async function SuperadminPage() {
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

  const protectedResponse = adminState.hasSuperAdminAccess
    ? await fetchAuthorizedApi({
        path: "/superadmin/dashboard",
        schema: protectedSuperAdminDataSchema,
      })
    : null;

  return (
    <SuperadminDashboard
      authState={adminState}
      errorMessage={
        !adminState.hasSuperAdminAccess
          ? "This user is authenticated, but the active market does not expose a super_admin membership yet."
          : protectedResponse && protectedResponse.status !== "ok"
            ? protectedResponse.message
            : null
      }
      market={runtime.market.market}
      protectedData={
        protectedResponse?.status === "ok" ? protectedResponse.data : null
      }
    />
  );
}
