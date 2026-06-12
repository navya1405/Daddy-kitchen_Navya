import * as React from "react";
import { Clock, Bike } from "lucide-react";
import { cn } from "@/lib/utils";

interface DeliveryEstimateProps {
  /** Minimum delivery time in minutes */
  minTime: number;
  /** Maximum delivery time in minutes */
  maxTime: number;
  /** Variant style */
  variant?: "default" | "compact" | "detailed";
  /** Show icon */
  showIcon?: boolean;
  /** Additional className */
  className?: string;
}

/**
 * DeliveryEstimate - Time estimate chip/badge
 */
export function DeliveryEstimate({
  minTime,
  maxTime,
  variant = "default",
  showIcon = true,
  className,
}: DeliveryEstimateProps) {
  const formatTime = (min: number, max: number) => {
    if (min === max) return `${min} min`;
    return `${min}-${max} min`;
  };

  if (variant === "compact") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-xs text-muted-foreground",
          className,
        )}
      >
        {showIcon && <Clock className="size-3" />}
        {formatTime(minTime, maxTime)}
      </span>
    );
  }

  if (variant === "detailed") {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-lg bg-surface-cool px-3 py-2",
          className,
        )}
      >
        <Bike className="size-4 text-accent" />
        <div className="flex flex-col">
          <span className="text-sm font-medium">
            {formatTime(minTime, maxTime)}
          </span>
          <span className="text-xs text-muted-foreground">Delivery time</span>
        </div>
      </div>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground",
        className,
      )}
    >
      {showIcon && <Clock className="size-3" />}
      {formatTime(minTime, maxTime)}
    </span>
  );
}

interface DeliveryFeeBadgeProps {
  /** Delivery fee in smallest currency unit (0 for free delivery) */
  fee: number;
  /** Currency symbol */
  currency?: string;
  /** Additional className */
  className?: string;
}

/**
 * DeliveryFeeBadge - Shows delivery fee or free delivery
 */
export function DeliveryFeeBadge({
  fee,
  currency = "\u20B9",
  className,
}: DeliveryFeeBadgeProps) {
  const isFree = fee === 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        isFree ? "bg-accent/10 text-accent" : "bg-muted text-muted-foreground",
        className,
      )}
    >
      <Bike className="size-3" />
      {isFree
        ? "Free delivery"
        : `${currency}${(fee / 100).toFixed(0)} delivery`}
    </span>
  );
}
