import { PageHeaderSkeleton } from "@/components/shared/skeletons/page-header-skeleton";

export default function AdminLoading() {
  return (
    <div className="p-6">
      <PageHeaderSkeleton />
    </div>
  );
}
