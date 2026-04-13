import { headers } from "next/headers";

import { AccountDashboard } from "@/components/account/account-dashboard";
import { auth } from "@/lib/auth";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { protectedAccountDataSchema } from "@repo/shared";

export default async function AccountPage() {
  const runtime = await getRequestRuntimeConfig();
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  const accountResponse = session
    ? await fetchAuthorizedApi({
        path: "/account/me",
        schema: protectedAccountDataSchema,
      })
    : null;

  return (
    <AccountDashboard
      accountData={
        accountResponse?.status === "ok" ? accountResponse.data : null
      }
      errorMessage={
        accountResponse && accountResponse.status !== "ok"
          ? accountResponse.message
          : null
      }
      market={runtime.market.market}
    />
  );
}
