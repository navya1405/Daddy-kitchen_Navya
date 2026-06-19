import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type TableSkeletonProps = {
  rows?: number;
  columns?: number;
  className?: string;
};

export function TableSkeleton({
  rows = 5,
  columns = 4,
  className,
}: TableSkeletonProps) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden>
      <Skeleton className="h-10 w-full rounded-lg" />
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex gap-3">
          {Array.from({ length: columns }, (_, col) => (
            <Skeleton
              key={col}
              className={cn(
                "h-12 flex-1 rounded-lg",
                col === 0 && "max-w-[40%]",
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
