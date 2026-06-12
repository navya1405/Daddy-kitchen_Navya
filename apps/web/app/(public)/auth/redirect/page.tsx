import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { readAdminAuthStateSafely } from "@/lib/admin-auth";
import { getPortalRedirectPath } from "@/lib/portal-redirect";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export const dynamic = "force-dynamic";

export default async function AuthRedirectPage() {
  const requestHeaders = await headers();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return (
      <PageStatusPanel
        title="Sign-in redirect unavailable"
        description={sessionResult.message}
      />
    );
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
    return (
      <PageStatusPanel
        title="Sign-in redirect unavailable"
        description={authStateResult.message}
      />
    );
  }

  const authState = authStateResult.authState;
  const portalPath = getPortalRedirectPath(authState?.memberships ?? []);

  redirect(portalPath ?? "/account");
}
