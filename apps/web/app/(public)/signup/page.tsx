import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AuthEntryPage } from "@/components/auth/auth-entry-page";
import { auth } from "@/lib/auth";
import { getPortalRedirectPath } from "@/lib/portal-redirect";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { protectedAccountDataSchema } from "@repo/shared";

export default async function SignupPage() {
  const runtime = await getRequestRuntimeConfig();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (session) {
    const accountResponse = await fetchAuthorizedApi({
      path: "/account/me",
      schema: protectedAccountDataSchema,
    });

    if (accountResponse.status === "ok") {
      redirect(
        getPortalRedirectPath(accountResponse.data.memberships) ?? "/account",
      );
    }
  }

  return <AuthEntryPage market={runtime.market.market} mode="sign-up" />;
}
