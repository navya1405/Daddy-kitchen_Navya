import { Skeleton } from "@/components/ui/skeleton";

export function MenuItemDetailSkeleton({
  compact = false,
}: {
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="space-y-3" aria-hidden>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    );
  }

  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-14 w-full rounded-2xl" />
    </div>
  );
}
