import { Skeleton } from "@/components/ui/skeleton";

export function HomePageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-3 sm:px-6">
      <div className="w-full overflow-hidden rounded-2xl md:rounded-[1.25rem]">
        <div className="flex gap-1 bg-background pt-2 sm:pt-2.5">
          <Skeleton className="h-20 flex-1 rounded-t-xl sm:h-[5.25rem]" />
          <Skeleton className="h-20 flex-1 rounded-t-lg sm:h-[5.25rem]" />
          <Skeleton className="h-20 flex-1 rounded-t-lg sm:h-[5.25rem]" />
        </div>
        <Skeleton className="min-h-[22rem] rounded-b-2xl md:min-h-[24rem] md:rounded-b-[1.25rem]" />
      </div>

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
              <Skeleton
                key={index}
                className="aspect-[1.05/1] rounded-xl"
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
