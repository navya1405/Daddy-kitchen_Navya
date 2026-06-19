import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type PageHeaderSkeletonProps = {
  className?: string;
  showSubtitle?: boolean;
};

export function PageHeaderSkeleton({
  className,
  showSubtitle = true,
}: PageHeaderSkeletonProps) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden>
      <Skeleton className="h-8 w-48 sm:h-9" />
      {showSubtitle ? <Skeleton className="h-4 w-64" /> : null}
    </div>
  );
}
