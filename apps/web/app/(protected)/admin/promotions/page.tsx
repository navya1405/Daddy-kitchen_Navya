import { PromoCodesManager } from "@/components/admin/promo-codes-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminPromotionsPage() {
  const runtime = await getRequestRuntimeConfig();
  return <PromoCodesManager market={runtime.market.market} />;
}
