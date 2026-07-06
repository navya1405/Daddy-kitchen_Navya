import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder for catalog rails below the hero. */
export function HomeBodySkeleton() {
  return (
    <>
      <section className="mt-7 sm:mt-8">
        <Skeleton className="mb-4 h-6 w-40 sm:mb-5" />
        <div className="flex gap-3 overflow-hidden sm:gap-4">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="w-[10.5rem] flex-none overflow-hidden rounded-2xl border border-primary-100 sm:w-[12rem]"
            >
              <Skeleton className="aspect-[4/3] rounded-none" />
              <div className="space-y-2 p-3">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-12" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-7 sm:mt-8">
        <Skeleton className="mb-4 h-6 w-44 sm:mb-5" />
        <div className="flex gap-4 overflow-hidden sm:gap-5">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="flex w-[4.5rem] flex-col items-center gap-2 sm:w-20"
            >
              <Skeleton className="size-[4.5rem] rounded-full sm:size-20" />
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-7 rounded-xl border border-border bg-card sm:mt-8">
        <div className="px-4 py-5 sm:px-6 sm:py-6">
          <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-8 w-32 sm:w-36" />
            </div>
            <Skeleton className="h-10 w-28 rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="aspect-[1.05/1] rounded-xl" />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
