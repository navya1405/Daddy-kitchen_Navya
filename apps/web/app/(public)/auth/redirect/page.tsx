import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { readAdminAuthState } from "@/lib/admin-auth";
import { getPortalRedirectPath } from "@/lib/portal-redirect";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export const dynamic = "force-dynamic";

export default async function AuthRedirectPage() {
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
  const portalPath = getPortalRedirectPath(authState?.memberships ?? []);

  redirect(portalPath ?? "/account");
}
