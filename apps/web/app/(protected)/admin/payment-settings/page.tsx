import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PaymentSettingsManager } from "@/components/admin/payment-settings-manager";
import { readAdminAuthStateSafely } from "@/lib/admin-auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export default async function AdminPaymentSettingsPage() {
  const requestHeaders = await headers();
  const runtime = await getRequestRuntimeConfig();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return (
      <PaymentSettingsManager
        market={runtime.market.market}
        outletCode={null}
      />
    );
  }

  if (!sessionResult.session) {
    redirect("/login");
  }

  const adminStateResult = await readAdminAuthStateSafely(
    sessionResult.session.user.id,
    runtime.market.market,
  );
  const outletCode =
    adminStateResult.status === "ok"
      ? (adminStateResult.authState?.accessibleOutlets[0]?.code ?? null)
      : null;

  return (
    <PaymentSettingsManager
      market={runtime.market.market}
      outletCode={outletCode}
    />
  );
}
