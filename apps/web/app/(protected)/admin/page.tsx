export default function AdminOverviewPage() {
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

      <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
        Overview widgets are coming soon.
      </div>
    </section>
  );
}
