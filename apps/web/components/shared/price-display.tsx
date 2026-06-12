import * as React from "react";
import { cn } from "@/lib/utils";

interface PriceDisplayProps {
  /** Current price in smallest currency unit (paise/cents) */
  price: number;
  /** Original price for showing discount (in smallest currency unit) */
  originalPrice?: number;
  /** Currency symbol */
  currency?: string;
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Additional className */
  className?: string;
}

const sizeClasses = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg font-semibold",
};

/**
 * PriceDisplay - Formatted price with optional strike-through for discounts
 */
export function PriceDisplay({
  price,
  originalPrice,
  currency = "\u20B9",
  size = "md",
  className,
}: PriceDisplayProps) {
  const formatPrice = (value: number) => {
    return (value / 100).toFixed(2).replace(/\.00$/, "");
  };

  const hasDiscount = originalPrice && originalPrice > price;

  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <span className={cn("font-medium text-foreground", sizeClasses[size])}>
        {currency}
        {formatPrice(price)}
      </span>
      {hasDiscount && (
        <span className="text-sm text-muted-foreground line-through">
          {currency}
          {formatPrice(originalPrice)}
        </span>
      )}
    </div>
  );
}

interface DiscountBadgeProps {
  /** Discount percentage */
  percentage: number;
  className?: string;
}

/**
 * DiscountBadge - Shows discount percentage
 */
export function DiscountBadge({ percentage, className }: DiscountBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground",
        className,
      )}
    >
      {percentage}% OFF
    </span>
  );
}
