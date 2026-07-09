"use client";

import type { KdsOrderItemDto } from "@repo/shared";
import { useState } from "react";

import { cn } from "@/lib/utils";

type OrderItemLine = Pick<
  KdsOrderItemDto,
  "id" | "quantity" | "name" | "note" | "status"
>;

type KdsOrderItemsListProps = {
  items: OrderItemLine[];
  /** compact = table cells & dialogs; detailed = full panels with notes */
  variant?: "compact" | "detailed";
  maxVisible?: number;
  showNotes?: boolean;
  showStatus?: boolean;
  /** Truncate long item names in compact rows */
  clampItemNames?: boolean;
  /** Show "+N more items" row when maxVisible truncates the list */
  showOverflowHint?: boolean;
  /** Allow clicking the "+N more items" hint to expand the full list */
  expandable?: boolean;
  className?: string;
};

function QuantityBadge({
  quantity,
  size = "sm",
}: {
  quantity: number;
  size?: "sm" | "md";
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded border border-[#D8CAB5] bg-white font-bold tabular-nums text-foreground",
        size === "sm" ? "size-5 text-[0.625rem]" : "size-6 text-xs",
      )}
      aria-hidden
    >
      {quantity}
    </span>
  );
}

/** Swiggy-style stacked lines: qty badge + item name, one row per dish. */
export function KdsOrderItemsList({
  items,
  variant = "compact",
  maxVisible,
  showNotes = variant === "detailed",
  showStatus = false,
  clampItemNames = false,
  showOverflowHint = true,
  expandable = false,
  className,
}: KdsOrderItemsListProps) {
  const [expanded, setExpanded] = useState(false);
  const effectiveMax = expandable && expanded ? undefined : maxVisible;
  const visible = effectiveMax ? items.slice(0, effectiveMax) : items;
  const hiddenCount = maxVisible ? Math.max(0, items.length - maxVisible) : 0;

  return (
    <ul
      className={cn(
        variant === "compact" ? "space-y-1.5" : "space-y-2.5",
        className,
      )}
    >
      {visible.map((line) => (
        <li key={line.id} className="flex items-start gap-2">
          <QuantityBadge
            quantity={line.quantity}
            size={variant === "compact" ? "sm" : "md"}
          />
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "leading-snug text-foreground",
                variant === "compact" ? "text-sm" : "text-sm font-medium",
                clampItemNames && "line-clamp-2",
              )}
            >
              {line.name}
            </p>
            {showNotes && line.note ? (
              <p className="mt-0.5 text-xs font-medium text-primary">
                Note: {line.note}
              </p>
            ) : null}
          </div>
          {showStatus ? (
            <span className="shrink-0 text-xs capitalize text-muted-foreground">
              {line.status}
            </span>
          ) : null}
        </li>
      ))}
      {expandable && expanded ? (
        <li className="pl-7">
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="text-xs font-semibold text-primary hover:underline"
          >
            Show less
          </button>
        </li>
      ) : showOverflowHint && hiddenCount > 0 ? (
        <li className="pl-7">
          {expandable ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              +{hiddenCount} more item{hiddenCount === 1 ? "" : "s"}
            </button>
          ) : (
            <span className="text-xs font-semibold text-muted-foreground">
              +{hiddenCount} more item{hiddenCount === 1 ? "" : "s"}
            </span>
          )}
        </li>
      ) : null}
    </ul>
  );
}

/** Short comma-separated preview for tight headers (max N items). */
export function kdsOrderItemsInlinePreview(
  items: OrderItemLine[],
  maxItems = 3,
): string {
  const head = items
    .slice(0, maxItems)
    .map((line) => `${line.quantity}× ${line.name}`);
  const rest = items.length - maxItems;
  if (rest > 0) {
    head.push(`+${rest} more`);
  }
  return head.join(", ");
}
