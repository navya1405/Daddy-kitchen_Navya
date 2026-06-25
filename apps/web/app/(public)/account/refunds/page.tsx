import { AccountRefundListDtoSchema } from "@repo/shared";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { AccountRefundsList } from "@/components/account/refunds/account-refunds-list";
import { GuestAccountShell } from "@/components/public/guest-account-shell";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Button } from "@/components/ui/button";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export default async function AccountRefundsPage() {
  const runtime = await getRequestRuntimeConfig();
  const requestHeaders = await headers();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return (
      <PageShell>
        <PageStatusPanel
          title="Refunds unavailable"
          description={sessionResult.message}
        />
      </PageShell>
    );
  }

  if (!sessionResult.session) {
    return <GuestAccountShell market={runtime.market.market} />;
  }

  const refunds = await fetchAuthorizedApi({
    path: "/account/refunds",
    schema: AccountRefundListDtoSchema,
  });

  if (refunds.status === "unauthenticated") {
    return <GuestAccountShell market={runtime.market.market} />;
  }

  if (refunds.status !== "ok") {
    return (
      <PageShell>
        <PageStatusPanel
          title="Refunds unavailable"
          description={refunds.message}
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <header className="flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
          <Link href="/account">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Account
          </p>
          <h1 className="mt-1 text-2xl font-extrabold leading-tight">
            Refunds
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track card and gift-card refunds from cancelled orders.
          </p>
        </div>
      </header>

      <AccountRefundsList refunds={refunds.data.refunds} locale={runtime.market.locale} />
    </PageShell>
  );
}

function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      {children}
    </main>
  );
}
