import { KdsOrderCardsSkeleton } from "@/components/kds/kds-order-cards-skeleton";

export default function KdsLoading() {
  return (
    <div className="px-4 py-6 md:px-8 md:py-8">
      <KdsOrderCardsSkeleton count={3} />
    </div>
  );
}
