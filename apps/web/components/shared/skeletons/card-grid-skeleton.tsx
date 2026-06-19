import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type CardGridSkeletonProps = {
  count?: number;
  columns?: 2 | 3 | 4;
  aspect?: string;
  className?: string;
};

export function CardGridSkeleton({
  count = 6,
  columns = 3,
  aspect = "aspect-[1.05/1]",
  className,
}: CardGridSkeletonProps) {
  const gridClass =
    columns === 2
      ? "grid-cols-2"
      : columns === 4
        ? "grid-cols-2 sm:grid-cols-4"
        : "grid-cols-2 md:grid-cols-3";

  return (
    <div
      className={cn("grid gap-3 sm:gap-4", gridClass, className)}
      aria-hidden
    >
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={cn("rounded-xl", aspect)} />
      ))}
    </div>
  );
}
