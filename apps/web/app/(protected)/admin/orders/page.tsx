import { OrdersManager } from "@/components/admin/orders/orders-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminOrdersPage() {
  const runtime = await getRequestRuntimeConfig();
  return <OrdersManager market={runtime.market.market} />;
}
