import { StoreAnalysis } from "@/components/superadmin/analytics/store-analysis";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperadminStoreAnalysisPage({
  params,
}: {
  params: Promise<{ outletId: string }>;
}) {
  const { outletId } = await params;
  const runtime = await getRequestRuntimeConfig();
  return <StoreAnalysis market={runtime.market.market} outletId={outletId} />;
}
