import { BrandManager } from "@/components/admin/brand-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminBrandsPage() {
  const runtime = await getRequestRuntimeConfig();
  return <BrandManager market={runtime.market.market} />;
}
