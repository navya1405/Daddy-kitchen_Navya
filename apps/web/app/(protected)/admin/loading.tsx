import { AdminLoadingSkeleton } from "@/components/admin/admin-loading-skeleton";

export default function AdminLoading() {
  return (
    <div className="p-6">
      <AdminLoadingSkeleton withHeader withStats />
    </div>
  );
}
