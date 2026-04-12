import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminPage() {
  const runtime = await getRequestRuntimeConfig();

  return (
    <AdminDashboard
      runtime={{
        publicApiUrl: runtime.publicApiUrl,
        apiBasePath: runtime.apiBasePath,
        market: runtime.market.market,
        currency: runtime.market.currency,
        taxMode: runtime.market.taxMode,
        paymentProvider: runtime.market.paymentProvider,
      }}
    />
  );
}
