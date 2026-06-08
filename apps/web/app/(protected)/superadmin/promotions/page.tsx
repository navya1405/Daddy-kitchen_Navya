import { SuperAdminPromotionsOverview } from "@/components/superadmin/promotions-overview";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperAdminPromotionsPage() {
  const runtime = await getRequestRuntimeConfig();
  return <SuperAdminPromotionsOverview market={runtime.market.market} />;
}
