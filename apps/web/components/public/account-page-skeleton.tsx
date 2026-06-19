import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";
import { PageHeaderSkeleton } from "@/components/shared/skeletons/page-header-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export function AccountPageSkeleton() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-10 md:px-8 lg:py-14">
      <PageHeaderSkeleton />
      <Skeleton className="mt-6 h-24 w-full rounded-2xl" />
      <div className="mt-6">
        <CardListSkeleton count={3} height="h-20" />
      </div>
    </main>
  );
}
