import { StoresDirectory } from "@/components/superadmin/analytics/stores-directory";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperadminStoresPage() {
  const runtime = await getRequestRuntimeConfig();
  return <StoresDirectory market={runtime.market.market} />;
}
