import { cn } from "@/lib/utils";

import type { KdsOrderTiming } from "@repo/shared";

export type KdsChannel = "delivery" | "pickup";

export function TimingPill({ timing }: { timing: KdsOrderTiming }) {
  const isInstant = timing === "instant";
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-xs font-semibold text-white",
        isInstant ? "bg-emerald-600" : "bg-teal-600",
      )}
    >
      {isInstant ? "Instant" : "Pre-Order"}
    </span>
  );
}

export function ChannelPill({ channel }: { channel: KdsChannel }) {
  const map: Record<KdsChannel, { label: string; className: string }> = {
    delivery: { label: "Delivery", className: "bg-teal-600 text-white" },
    pickup: { label: "Pickup", className: "bg-sky-600 text-white" },
  };
  const entry = map[channel];
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
        entry.className,
      )}
    >
      {entry.label}
    </span>
  );
}
