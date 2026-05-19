import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PricingRulesManager } from "@/components/superadmin/pricing-rules-manager";
import { readAdminAuthState } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperadminPricingPage() {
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

  if (!adminState?.hasSuperAdminAccess) {
    return null;
  }

  return <PricingRulesManager market={runtime.market.market} />;
}
