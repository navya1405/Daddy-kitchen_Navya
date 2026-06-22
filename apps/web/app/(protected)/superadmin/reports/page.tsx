import { SalesReportManager } from "@/components/superadmin/reports/sales-report-manager";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function SuperadminReportsPage() {
  const runtime = await getRequestRuntimeConfig();
  return <SalesReportManager market={runtime.market.market} />;
}
