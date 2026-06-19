import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type DetailPanelSkeletonProps = {
  className?: string;
};

export function DetailPanelSkeleton({ className }: DetailPanelSkeletonProps) {
  return (
    <div className={cn("space-y-4", className)} aria-hidden>
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-64 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}
