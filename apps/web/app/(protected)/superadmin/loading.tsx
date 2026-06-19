import { TableSkeleton } from "@/components/shared/skeletons/table-skeleton";

export default function SuperadminLoading() {
  return (
    <div className="p-6">
      <TableSkeleton rows={6} columns={4} />
    </div>
  );
}
