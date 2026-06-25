import { RefundsManager } from "@/components/admin/refunds/refunds-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminRefundsPage() {
  const runtime = await getRequestRuntimeConfig();
  return <RefundsManager market={runtime.market.market} />;
}
