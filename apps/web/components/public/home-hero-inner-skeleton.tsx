import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder inside the persistent blue hero shell while hero data loads. */
export function HomeHeroInnerSkeleton() {
  return (
    <div className="flex w-full flex-col gap-4">
      <Skeleton className="h-4 w-28 rounded-md bg-primary-foreground/20" />
      <Skeleton className="h-10 w-48 max-w-full rounded-md bg-primary-foreground/20 sm:h-12 sm:w-56" />
      <Skeleton className="h-4 w-24 rounded-full bg-primary-foreground/15" />
      <Skeleton className="mt-2 aspect-[16/9] w-full rounded-xl bg-primary-foreground/10" />
    </div>
  );
}
