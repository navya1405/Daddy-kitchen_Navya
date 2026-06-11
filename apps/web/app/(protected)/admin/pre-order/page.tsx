import { PreOrderManager } from "@/components/admin/pre-order-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminPreOrderPage() {
  const runtime = await getRequestRuntimeConfig();
  return <PreOrderManager market={runtime.market.market} />;
}
