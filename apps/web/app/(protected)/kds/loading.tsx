import {
  KDS_INCOMING_CARDS_GRID,
  KdsOrderCardsSkeleton,
} from "@/components/kds/kds-order-cards-skeleton";

export default function KdsLoading() {
  return (
    <div className="px-4 py-6 md:px-8 md:py-8">
      <div className={KDS_INCOMING_CARDS_GRID}>
        <KdsOrderCardsSkeleton count={3} layout="grid" />
      </div>
    </div>
  );
}
