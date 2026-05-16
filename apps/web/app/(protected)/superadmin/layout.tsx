export const dynamic = "force-dynamic";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { SuperadminShell } from "@/components/superadmin/superadmin-shell";
import { readAdminAuthState } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperadminLayout({
  children,
}: {
  children: ReactNode;
}) {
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

  if (!adminState) {
    redirect("/login");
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
