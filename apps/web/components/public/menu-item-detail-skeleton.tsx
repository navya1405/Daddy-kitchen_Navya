import { Skeleton } from "@/components/ui/skeleton";

export function MenuItemDetailSkeleton() {
  return (
    <div className="space-y-4 p-4" aria-hidden>
      <Skeleton className="aspect-[4/3] w-full rounded-xl" />
      <Skeleton className="h-7 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <div className="flex gap-2 pt-2">
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 flex-1 rounded-full" />
      </div>
    </div>
  );
}
