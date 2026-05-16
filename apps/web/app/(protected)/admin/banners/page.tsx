import { BannerManager } from "@/components/admin/banner-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminBannersPage() {
  const runtime = await getRequestRuntimeConfig();
  return <BannerManager market={runtime.market.market} />;
}
