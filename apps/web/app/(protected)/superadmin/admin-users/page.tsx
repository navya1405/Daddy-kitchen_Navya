import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { AdminUsersManager } from "@/components/superadmin/admin-users-manager";
import { readAdminAuthStateSafely } from "@/lib/admin-auth";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";
import { protectedSuperAdminDataSchema } from "@repo/shared";

export default async function SuperadminAdminUsersPage() {
  const requestHeaders = await headers();
  const runtime = await getRequestRuntimeConfig();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return (
      <PageStatusPanel
        title="Admin user management is temporarily unavailable"
        description={sessionResult.message}
      />
    );
  }

  const session = sessionResult.session;

  if (!session) {
    redirect("/login");
  }

  const adminStateResult = await readAdminAuthStateSafely(
    session.user.id,
    runtime.market.market,
  );
  if (adminStateResult.status === "unavailable") {
    return (
      <PageStatusPanel
        title="Admin user management is temporarily unavailable"
        description={adminStateResult.message}
      />
    );
  }

  const adminState = adminStateResult.authState;

  if (!adminState?.hasSuperAdminAccess) {
    return null;
  }

  const protectedResponse = await fetchAuthorizedApi({
    path: "/superadmin/dashboard",
    schema: protectedSuperAdminDataSchema,
  });

  if (protectedResponse.status !== "ok") {
    return (
      <PageStatusPanel
        title="Admin user management is temporarily unavailable"
        description={protectedResponse.message}
      />
    );
  }

  return <AdminUsersManager market={runtime.market.market} />;
}
