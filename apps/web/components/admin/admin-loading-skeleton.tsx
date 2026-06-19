import { CardGridSkeleton } from "@/components/shared/skeletons/card-grid-skeleton";
import { TableSkeleton } from "@/components/shared/skeletons/table-skeleton";
import { cn } from "@/lib/utils";

type AdminLoadingSkeletonProps = {
  variant?: "table" | "grid";
  className?: string;
};

export function AdminLoadingSkeleton({
  variant = "table",
  className,
}: AdminLoadingSkeletonProps) {
  return (
    <div className={cn("py-4", className)} aria-hidden>
      {variant === "grid" ? (
        <CardGridSkeleton count={6} columns={3} />
      ) : (
        <TableSkeleton rows={6} columns={4} />
      )}
    </div>
  );
}
