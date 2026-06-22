import { ReportsManager } from "@/components/admin/reports/reports-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminReportsPage() {
  const runtime = await getRequestRuntimeConfig();
  return <ReportsManager market={runtime.market.market} />;
}
