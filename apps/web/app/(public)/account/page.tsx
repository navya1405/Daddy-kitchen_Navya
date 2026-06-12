import { protectedAccountDataSchema } from "@repo/shared";
import { headers } from "next/headers";

import { AccountDashboard } from "@/components/account/account-dashboard";
import { GuestAccountShell } from "@/components/public/guest-account-shell";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export default async function AccountPage() {
  const runtime = await getRequestRuntimeConfig();
  const requestHeaders = await headers();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-10 md:px-8 lg:py-14">
        <PageStatusPanel
          title="Account unavailable"
          description={sessionResult.message}
        />
      </main>
    );
  }

  const session = sessionResult.session;

  if (!session) {
    return <GuestAccountShell market={runtime.market.market} />;
  }

  const account = await fetchAuthorizedApi({
    path: "/account/me",
    schema: protectedAccountDataSchema,
  });

  if (account.status === "unauthenticated") {
    return <GuestAccountShell market={runtime.market.market} />;
  }

  if (account.status !== "ok") {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-10 md:px-8 lg:py-14">
        <PageStatusPanel
          title="Account unavailable"
          description={account.message}
        />
      </main>
    );
  }

  return (
    <AccountDashboard
      market={runtime.market.market}
      accountData={account.data}
    />
  );
}
