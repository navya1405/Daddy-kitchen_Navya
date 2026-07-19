import { Clock3 } from "lucide-react";
import type { EffectiveOutletAvailabilityDto } from "@repo/shared";

import { formatNextOpen } from "@/lib/outlet-availability";
import { cn } from "@/lib/utils";

export function OutletClosedNotice({
  availability,
  locale,
  compact = false,
  prominent = false,
  scheduledClosedMessage = "You can still place a preorder for a future time.",
}: {
  availability: EffectiveOutletAvailabilityDto;
  locale: string;
  compact?: boolean;
  prominent?: boolean;
  scheduledClosedMessage?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border text-foreground",
        prominent
          ? "border-primary/30 bg-primary-50 p-4 shadow-lg shadow-primary/10 ring-1 ring-primary/10 sm:p-5"
          : "border-border bg-muted/40 p-4",
      )}
      role="status"
    >
      <div className="flex gap-3">
        <Clock3
          className={cn(
            "mt-0.5 shrink-0",
            prominent ? "size-6 text-primary" : "size-5 text-muted-foreground",
          )}
          aria-hidden
        />
        <div>
          <p className={cn("font-semibold", prominent && "text-base sm:text-lg")}>
            This outlet is currently closed
          </p>
          <p
            className={cn(
              "mt-1 text-sm text-muted-foreground",
              prominent && "font-medium text-foreground/80",
            )}
          >
            {formatNextOpen(availability, locale)}.
            {!compact && availability.reason === "scheduled_closed" && availability.preorderOrderingOpen
              ? ` ${scheduledClosedMessage}`
              : " Delivery and takeaway are temporarily unavailable."}
          </p>
        </div>
      </div>
    </div>
  );
}
