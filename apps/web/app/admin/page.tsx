import { headers } from "next/headers";

import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { readAdminAuthState } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminPage() {
  const requestHeaders = await headers();
  const runtime = await getRequestRuntimeConfig();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });
  const adminState = session
    ? await readAdminAuthState(session.user.id, runtime.market.market)
    : null;

  return (
    <AdminDashboard
      initialAuthState={adminState}
      runtime={{
        market: runtime.market.market,
        currency: runtime.market.currency,
        taxMode: runtime.market.taxMode,
        paymentProvider: runtime.market.paymentProvider,
      }}
    />
  );
}
