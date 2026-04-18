import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { OutletsManager } from "@/components/superadmin/outlets-manager";
import { readAdminAuthState } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { protectedSuperAdminDataSchema } from "@repo/shared";

export default async function SuperadminOutletsPage() {
  const requestHeaders = await headers();
  const runtime = await getRequestRuntimeConfig();
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session) {
    redirect("/login");
  }

  const adminState = await readAdminAuthState(
    session.user.id,
    runtime.market.market,
  );

  if (!adminState?.hasSuperAdminAccess) {
    return null;
  }

  const protectedResponse = await fetchAuthorizedApi({
    path: "/superadmin/dashboard",
    schema: protectedSuperAdminDataSchema,
  });

  if (protectedResponse.status !== "ok") {
    return (
      <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3">
        <p className="text-sm text-destructive font-medium">
          {protectedResponse.message}
        </p>
      </div>
    );
  }

  return <OutletsManager market={runtime.market.market} />;
}
