import * as React from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingBadgeProps {
  /** Rating value (0-5) */
  rating: number;
  /** Number of reviews (optional) */
  reviewCount?: number;
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Show full stars (interactive display) */
  showStars?: boolean;
  /** Additional className */
  className?: string;
}

const sizeClasses = {
  sm: "text-xs gap-0.5",
  md: "text-sm gap-1",
  lg: "text-base gap-1.5",
};

const iconSizes = {
  sm: "size-3",
  md: "size-3.5",
  lg: "size-4",
};

/**
 * RatingBadge - Star rating display with optional review count
 */
export function RatingBadge({
  rating,
  reviewCount,
  size = "md",
  showStars = false,
  className,
}: RatingBadgeProps) {
  const displayRating = Math.min(5, Math.max(0, rating)).toFixed(1);

  if (showStars) {
    return (
      <div className={cn("flex items-center", sizeClasses[size], className)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              iconSizes[size],
              star <= rating
                ? "fill-amber-400 text-amber-400"
                : "fill-muted text-muted",
            )}
          />
        ))}
        {reviewCount !== undefined && (
          <span className="ml-1.5 text-muted-foreground">({reviewCount})</span>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-md bg-accent px-2 py-0.5 font-medium text-accent-foreground",
        sizeClasses[size],
        className,
      )}
    >
      <Star className={cn(iconSizes[size], "fill-current")} />
      <span>{displayRating}</span>
      {reviewCount !== undefined && (
        <span className="text-accent-foreground/70">({reviewCount})</span>
      )}
    </div>
  );
}

interface RatingStarsProps {
  /** Rating value (0-5) */
  rating: number;
  /** Size of stars */
  size?: "sm" | "md" | "lg";
  /** Additional className */
  className?: string;
}

/**
 * RatingStars - Displays rating as filled stars
 */
export function RatingStars({
  rating,
  size = "md",
  className,
}: RatingStarsProps) {
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((star) => {
        const fillPercentage = Math.min(
          100,
          Math.max(0, (rating - star + 1) * 100),
        );

        return (
          <div key={star} className="relative">
            <Star className={cn(iconSizes[size], "fill-muted text-muted")} />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${fillPercentage}%` }}
            >
              <Star
                className={cn(iconSizes[size], "fill-amber-400 text-amber-400")}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
