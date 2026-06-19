import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type CardListSkeletonProps = {
  count?: number;
  height?: string;
  className?: string;
};

export function CardListSkeleton({
  count = 3,
  height = "h-40",
  className,
}: CardListSkeletonProps) {
  return (
    <div className={cn("space-y-3", className)} aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className={cn("w-full rounded-xl", height)} />
      ))}
    </div>
  );
}
