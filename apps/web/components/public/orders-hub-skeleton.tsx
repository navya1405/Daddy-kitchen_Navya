import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";
import { PageHeaderSkeleton } from "@/components/shared/skeletons/page-header-skeleton";

export function OrdersHubSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeaderSkeleton />
      <div className="mt-6">
        <CardListSkeleton count={4} height="h-28" />
      </div>
    </div>
  );
}
