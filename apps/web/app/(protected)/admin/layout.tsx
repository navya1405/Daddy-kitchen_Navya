export const dynamic = "force-dynamic";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { readAdminAuthState } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminLayout({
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

  if (!adminState || !adminState.hasAdminAccess) {
    redirect("/");
  }

  return (
    <div
      data-role="admin"
      className="fixed inset-0 overflow-hidden bg-background text-foreground"
    >
      <AdminShell authState={adminState}>{children}</AdminShell>
    </div>
  );
}
