import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AccountDashboard } from "@/components/account/account-dashboard";
import { auth } from "@/lib/auth";
import { getPortalRedirectPath } from "@/lib/portal-redirect";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { protectedAccountDataSchema } from "@repo/shared";

export default async function AccountPage() {
  const runtime = await getRequestRuntimeConfig();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session) {
    redirect("/login");
  }

  const accountResponse = await fetchAuthorizedApi({
    path: "/account/me",
    schema: protectedAccountDataSchema,
  });

  if (accountResponse.status !== "ok") {
    redirect("/login");
  }

  const portalRedirectPath = getPortalRedirectPath(
    accountResponse.data.memberships,
  );

  if (portalRedirectPath) {
    redirect(portalRedirectPath);
  }

  return (
    <AccountDashboard
      accountData={accountResponse.data}
      market={runtime.market.market}
    />
  );
}
