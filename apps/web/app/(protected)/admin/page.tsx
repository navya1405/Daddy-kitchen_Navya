import { AdminDashboard } from "@/components/admin/dashboard/admin-dashboard";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminOverviewPage() {
  const runtime = await getRequestRuntimeConfig();

  return <AdminDashboard market={runtime.market.market} />;
}
