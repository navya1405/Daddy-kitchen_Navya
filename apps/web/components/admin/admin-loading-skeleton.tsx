import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type AdminLoadingSkeletonProps = {
  /**
   * Shape of the content being loaded.
   * - `list`  → full-width record rows (tables, item lists)
   * - `cards` → responsive grid of tall cards (brand cards, editable card grids)
   * - `form`  → stacked fields and toggles (settings/config panels)
   */
  variant?: "list" | "cards" | "form";
  /** Number of placeholder rows/cards (list, cards) or fields (form). */
  rows?: number;
  /** Render a page-header placeholder above the content. Use in route `loading.tsx`. */
  withHeader?: boolean;
  /** Render a KPI stat-card row above the content (dashboards, reports, summaries). */
  withStats?: boolean;
  className?: string;
};

export function AdminLoadingSkeleton({
  variant = "list",
  rows = 5,
  withHeader = false,
  withStats = false,
  className,
}: AdminLoadingSkeletonProps) {
  return (
    <div className={cn("space-y-6", className)} aria-hidden>
      {withHeader ? <HeaderSkeleton /> : null}
      {withStats ? <StatsSkeleton /> : null}
      {variant === "form" ? (
        <FormSkeleton rows={rows} />
      ) : variant === "cards" ? (
        <CardsSkeleton cards={rows} />
      ) : (
        <ListSkeleton rows={rows} />
      )}
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-4 w-full max-w-md" />
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="space-y-3 rounded-lg border border-border/60 bg-card p-4"
        >
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 rounded-md" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-3 w-28" />
        </div>
      ))}
    </div>
  );
}

function ListSkeleton({ rows }: { rows: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 rounded-lg border border-border/60 bg-card p-4"
        >
          <Skeleton className="size-11 shrink-0 rounded-md" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="hidden h-4 w-20 sm:block" />
          <Skeleton className="h-8 w-16 shrink-0 rounded-md" />
        </div>
      ))}
    </div>
  );
}

function CardsSkeleton({ cards }: { cards: number }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {Array.from({ length: cards }, (_, index) => (
        <div
          key={index}
          className="space-y-4 rounded-lg border border-border/60 bg-card p-4"
        >
          <div className="flex items-start gap-4">
            <Skeleton className="size-16 shrink-0 rounded-md" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-20 w-full rounded-md" />
          <div className="flex justify-end">
            <Skeleton className="h-9 w-24 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

function FormSkeleton({ rows }: { rows: number }) {
  return (
    <div className="space-y-5 rounded-lg border border-border/60 bg-card p-5">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-4 border-b border-border/40 pb-5 last:border-0 last:pb-0"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-full max-w-sm" />
          </div>
          <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
        </div>
      ))}
      <Skeleton className="h-10 w-32 rounded-md" />
    </div>
  );
}
