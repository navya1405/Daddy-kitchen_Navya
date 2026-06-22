import { SuperadminOverview } from "@/components/superadmin/superadmin-overview";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperadminOverviewPage() {
  const runtime = await getRequestRuntimeConfig();
  return <SuperadminOverview market={runtime.market.market} />;
}
