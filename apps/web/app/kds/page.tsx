import { KdsDashboard } from "@/components/kds/kds-dashboard";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function KdsPage() {
  const runtime = await getRequestRuntimeConfig();

  return (
    <KdsDashboard
      runtime={{
        publicApiUrl: runtime.publicApiUrl,
        apiBasePath: runtime.apiBasePath,
        market: runtime.market,
      }}
    />
  );
}
