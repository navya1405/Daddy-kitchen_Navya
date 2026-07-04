export const dynamic = "force-dynamic";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { SuperadminShell } from "@/components/superadmin/superadmin-shell";
import { readAdminAuthStateSafely } from "@/lib/admin-auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export default async function SuperadminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const requestHeaders = await headers();
  const runtime = await getRequestRuntimeConfig();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return <UnavailablePanel message={sessionResult.message} />;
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
    return <UnavailablePanel message={adminStateResult.message} />;
  }

  const adminState = adminStateResult.authState;

  if (!adminState || !adminState.hasSuperAdminAccess) {
    redirect("/");
  }

  return (
    <div
      data-role="superadmin"
      className="min-h-screen bg-background text-foreground"
    >
      <SuperadminShell authState={adminState}>{children}</SuperadminShell>
    </div>
  );
}

function UnavailablePanel({ message }: { message: string }) {
  return (
    <div
      data-role="superadmin"
      className="min-h-screen bg-background p-6 text-foreground"
    >
      <PageStatusPanel title="Superadmin unavailable" description={message} />
    </div>
  );
}
