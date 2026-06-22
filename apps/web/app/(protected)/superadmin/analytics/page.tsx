import { AnalyticsManager } from "@/components/superadmin/analytics/analytics-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperadminAnalyticsPage() {
  const runtime = await getRequestRuntimeConfig();
  return <AnalyticsManager market={runtime.market.market} />;
}
