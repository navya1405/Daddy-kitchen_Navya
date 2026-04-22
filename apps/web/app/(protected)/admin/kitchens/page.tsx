import { KitchensManager } from "@/components/admin/kitchens-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminKitchensPage() {
  const runtime = await getRequestRuntimeConfig();
  return <KitchensManager market={runtime.market.market} />;
}
