import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";

export default function SavedAddressesLoading() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <CardListSkeleton count={3} height="h-24" />
    </div>
  );
}
