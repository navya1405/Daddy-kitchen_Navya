import { SuperAdminClubOffersOverview } from "@/components/superadmin/club-offers-overview";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperAdminClubPage() {
  const runtime = await getRequestRuntimeConfig();
  return <SuperAdminClubOffersOverview market={runtime.market.market} />;
}
