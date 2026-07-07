import { AdminLoadingSkeleton } from "@/components/admin/admin-loading-skeleton";

export default function SuperadminLoading() {
  return (
    <div className="p-6">
      <AdminLoadingSkeleton withHeader withStats rows={6} />
    </div>
  );
}
