import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";

export default function DeliveryLoading() {
  return (
    <div className="px-4 py-6 md:px-8">
      <CardListSkeleton count={3} height="h-40" />
    </div>
  );
}
