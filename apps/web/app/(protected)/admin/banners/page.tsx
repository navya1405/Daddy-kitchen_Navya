import { BannerManager } from "@/components/admin/banner-manager";
import { OfferManager } from "@/components/admin/offer-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminBannersPage() {
  const runtime = await getRequestRuntimeConfig();
  return (
    <div className="space-y-8">
      <BannerManager market={runtime.market.market} />
      <OfferManager market={runtime.market.market} />
    </div>
  );
}
