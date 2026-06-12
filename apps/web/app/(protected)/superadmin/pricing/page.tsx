import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { PricingRulesManager } from "@/components/superadmin/pricing-rules-manager";
import { readAdminAuthStateSafely } from "@/lib/admin-auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export default async function SuperadminPricingPage() {
  const requestHeaders = await headers();
  const runtime = await getRequestRuntimeConfig();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return (
      <PageStatusPanel
        title="Pricing unavailable"
        description={sessionResult.message}
      />
    );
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
    return (
      <PageStatusPanel
        title="Pricing unavailable"
        description={adminStateResult.message}
      />
    );
  }

  const adminState = adminStateResult.authState;

  if (!adminState?.hasSuperAdminAccess) {
    return null;
  }

  return <PricingRulesManager market={runtime.market.market} />;
}
