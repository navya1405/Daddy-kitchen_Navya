import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export function OutletPageSkeleton() {
  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-6">
        <div className="overflow-hidden rounded-2xl border-2 border-border bg-card sm:rounded-3xl">
          <Skeleton className="h-48 rounded-none sm:h-56" />
          <div className="space-y-3 p-6">
            <Skeleton className="h-10 w-full rounded-xl" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Skeleton className="h-12 rounded-xl" />
              <Skeleton className="h-12 rounded-xl" />
              <Skeleton className="h-12 rounded-xl" />
              <Skeleton className="h-12 rounded-xl" />
            </div>
          </div>
        </div>
        <div className="mt-8">
          <CardListSkeleton count={3} height="h-32" />
        </div>
      </div>
    </div>
  );
}
