import type { SuperAdminAnalyticsStoreStatus } from "@repo/shared";

import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<
  SuperAdminAnalyticsStoreStatus,
  { label: string; className: string }
> = {
  active: {
    label: "Active",
    className: "border-success bg-success/10 text-success",
  },
  launching: {
    label: "Launching",
    className: "border-primary bg-primary/10 text-primary",
  },
  pilot: {
    label: "Pilot",
    className: "border-warning bg-warning/10 text-warning",
  },
};

export function StoreStatusBadge({
  status,
}: {
  status: SuperAdminAnalyticsStoreStatus;
}) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-md border px-2.5 py-0.5 text-[0.625rem] font-semibold",
        style.className,
      )}
    >
      {style.label}
    </span>
  );
}
