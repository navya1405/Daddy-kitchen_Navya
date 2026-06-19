import { PageHeaderSkeleton } from "@/components/shared/skeletons/page-header-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export function SearchPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 md:py-8">
      <div className="grid gap-5">
        <PageHeaderSkeleton />
        <Skeleton className="h-14 w-full rounded-2xl" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-20 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-8 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}
