export default function OutletLoading() {
  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-6">
        <div className="animate-pulse overflow-hidden rounded-2xl border-2 border-border bg-card sm:rounded-3xl">
          <div className="h-48 bg-primary/80 sm:h-56" />
          <div className="space-y-3 p-6">
            <div className="h-10 w-full rounded-xl bg-muted" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="h-12 rounded-xl bg-muted" />
              <div className="h-12 rounded-xl bg-muted" />
              <div className="h-12 rounded-xl bg-muted" />
              <div className="h-12 rounded-xl bg-muted" />
            </div>
          </div>
        </div>
        <div className="mt-8 space-y-4">
          <div className="h-32 animate-pulse rounded-xl border border-border bg-card" />
          <div className="h-32 animate-pulse rounded-xl border border-border bg-card" />
          <div className="h-32 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      </div>
    </div>
  );
}
