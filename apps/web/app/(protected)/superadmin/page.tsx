import { headers } from "next/headers";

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
  const adminState = session
    ? await readAdminAuthState(session.user.id, runtime.market.market)
    : null;
  const protectedResponse = adminState?.hasSuperAdminAccess
    ? await fetchAuthorizedApi({
        path: "/superadmin/dashboard",
        schema: protectedSuperAdminDataSchema,
      })
    : null;

  return (
    <SuperadminDashboard
      authState={adminState}
      errorMessage={
        adminState && !adminState.hasSuperAdminAccess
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
