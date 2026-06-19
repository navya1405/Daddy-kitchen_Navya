import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type KdsOrderCardsSkeletonProps = {
  count?: number;
  className?: string;
  variant?: "incoming" | "active";
};

export function KdsOrderCardsSkeleton({
  count = 3,
  className,
  variant = "incoming",
}: KdsOrderCardsSkeletonProps) {
  return (
    <div className={cn("flex gap-4 overflow-x-auto pb-4", className)} aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={cn(
            "min-w-[260px] max-w-[300px] flex-1 rounded-2xl border-2 p-4",
            variant === "incoming"
              ? "border-sky-600/20 bg-white"
              : "border-border bg-card",
          )}
        >
          <Skeleton className="h-5 w-24" />
          <Skeleton className="mt-3 h-4 w-16 rounded-full" />
          <div className="mt-5 space-y-2">
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="mt-6 h-10 rounded-xl" />
        </div>
      ))}
    </div>
  );
}
