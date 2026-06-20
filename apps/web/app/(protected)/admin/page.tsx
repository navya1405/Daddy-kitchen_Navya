import { PreOrderDashboardWidget } from "@/components/admin/preorder/preorder-dashboard-widget";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function AdminOverviewPage() {
  const runtime = await getRequestRuntimeConfig();

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
          Admin Console
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Admin Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Operational overview for your outlet. Metrics and live order activity
          will appear here.
        </p>
      </header>

      <PreOrderDashboardWidget market={runtime.market.market} />
    </section>
  );
}
