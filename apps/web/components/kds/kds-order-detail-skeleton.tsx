import { Skeleton } from "@/components/ui/skeleton";

export function KdsOrderDetailSkeleton() {
  return (
    <div className="min-h-[calc(100vh-6rem)] bg-zinc-800 px-4 py-6 md:px-10">
      <div className="mx-auto max-w-5xl space-y-4 rounded-3xl border-2 border-primary bg-white p-6 md:p-10">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    </div>
  );
}
