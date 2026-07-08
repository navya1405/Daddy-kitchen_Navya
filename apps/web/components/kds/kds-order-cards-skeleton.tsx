import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Responsive grid for incoming order cards (mobile → desktop). */
export const KDS_INCOMING_CARDS_GRID =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4";

type KdsOrderCardSkeletonProps = {
  variant?: "incoming" | "active";
  layout?: "grid" | "scroll";
  className?: string;
};

export function KdsOrderCardSkeleton({
  variant = "incoming",
  layout = "scroll",
  className,
}: KdsOrderCardSkeletonProps) {
  return (
    <div
      className={cn(
        "flex h-[292px] flex-col rounded-2xl border-2 p-4",
        layout === "scroll"
          ? "min-w-[260px] max-w-[300px] shrink-0 flex-none"
          : "w-full",
        variant === "incoming"
          ? "border-sky-600/20 bg-white"
          : "border-border bg-card",
        className,
      )}
      aria-hidden
    >
      <Skeleton className="h-5 w-24 shrink-0" />
      <Skeleton className="mt-2 h-4 w-28 shrink-0 rounded-full" />
      <div className="mt-3 h-[92px] shrink-0 space-y-2 overflow-hidden">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <div className="mt-auto shrink-0">
        <Skeleton className="h-3 w-full" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

type KdsOrderCardsSkeletonProps = {
  count?: number;
  className?: string;
  variant?: "incoming" | "active";
  layout?: "grid" | "scroll";
};

export function KdsOrderCardsSkeleton({
  count = 3,
  className,
  variant = "incoming",
  layout = "scroll",
}: KdsOrderCardsSkeletonProps) {
  const cards = Array.from({ length: count }, (_, index) => (
    <KdsOrderCardSkeleton key={index} variant={variant} layout={layout} />
  ));

  if (layout === "grid") {
    return <>{cards}</>;
  }

  return (
    <div
      className={cn("flex gap-4 overflow-x-auto pb-4", className)}
      aria-hidden
    >
      {cards}
    </div>
  );
}
