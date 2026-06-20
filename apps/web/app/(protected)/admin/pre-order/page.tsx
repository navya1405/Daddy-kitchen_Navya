import { PreOrderScreen } from "@/components/admin/preorder/pre-order-screen";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminPreOrderPage() {
  const runtime = await getRequestRuntimeConfig();
  return <PreOrderScreen market={runtime.market.market} />;
}
