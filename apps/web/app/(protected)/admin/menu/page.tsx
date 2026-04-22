import { MenuManager } from "@/components/admin/menu-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminMenuPage() {
  const runtime = await getRequestRuntimeConfig();
  return <MenuManager market={runtime.market.market} />;
}
