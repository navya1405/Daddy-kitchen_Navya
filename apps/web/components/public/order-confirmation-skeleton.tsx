import { Skeleton } from "@/components/ui/skeleton";

export function OrderConfirmationSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-2 sm:px-6 sm:pt-4">
      <Skeleton className="mb-2 h-8 w-32 rounded-full" />
      <Skeleton className="h-44 w-full rounded-3xl" />
      <Skeleton className="mt-3 h-36 w-full rounded-3xl" />
      <Skeleton className="mt-3 h-48 w-full rounded-3xl" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
      </div>
    </div>
  );
}
