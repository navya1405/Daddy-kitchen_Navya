import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChefHat, Utensils, Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { RatingBadge } from "./rating-badge";
import { DeliveryEstimate, DeliveryFeeBadge } from "./delivery-estimate";

interface KitchenCardProps {
  /** Unique kitchen/outlet identifier */
  id: string;
  /** Kitchen/outlet code for URL */
  code: string;
  /** Kitchen name */
  name: string;
  /** Cuisine types */
  cuisines: string[];
  /** Cover image URL */
  imageUrl?: string;
  /** Rating (0-5) */
  rating?: number;
  /** Number of reviews */
  reviewCount?: number;
  /** Min delivery time in minutes */
  minDeliveryTime?: number;
  /** Max delivery time in minutes */
  maxDeliveryTime?: number;
  /** Delivery fee in smallest currency unit */
  deliveryFee?: number;
  /** Is kitchen currently open */
  isOpen?: boolean;
  /** Promoted/featured badge */
  isPromoted?: boolean;
  /** Variant style */
  variant?: "default" | "compact" | "horizontal";
  /** Additional className */
  className?: string;
}

// Kitchen-specific colors based on name for visual variety
const kitchenStyles = [
  {
    gradient: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",
    iconColor: "text-amber-600",
  },
  {
    gradient: "linear-gradient(135deg, #fed7aa 0%, #fdba74 100%)",
    iconColor: "text-primary-600",
  },
  {
    gradient: "linear-gradient(135deg, #fecaca 0%, #fca5a5 100%)",
    iconColor: "text-red-500",
  },
  {
    gradient: "linear-gradient(135deg, #d9f99d 0%, #bef264 100%)",
    iconColor: "text-lime-600",
  },
  {
    gradient: "linear-gradient(135deg, #bbf7d0 0%, #86efac 100%)",
    iconColor: "text-green-600",
  },
  {
    gradient: "linear-gradient(135deg, #e9d5ff 0%, #d8b4fe 100%)",
    iconColor: "text-purple-600",
  },
] as const;

function getKitchenStyle(name: string) {
  // Simple hash based on name
  const hash = name
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return kitchenStyles[hash % kitchenStyles.length]!;
}

// Get appropriate icon for kitchen
function getKitchenIcon(name: string) {
  const lowerName = name.toLowerCase();
  if (
    lowerName.includes("tandoor") ||
    lowerName.includes("grill") ||
    lowerName.includes("bbq")
  ) {
    return Flame;
  }
  if (lowerName.includes("bites") || lowerName.includes("snack")) {
    return Utensils;
  }
  return ChefHat;
}

/**
 * KitchenCard - Restaurant/kitchen card component
 */
export function KitchenCard({
  id,
  code,
  name,
  cuisines,
  imageUrl,
  rating,
  reviewCount,
  minDeliveryTime = 25,
  maxDeliveryTime = 35,
  deliveryFee = 0,
  isOpen = true,
  isPromoted = false,
  variant = "default",
  className,
}: KitchenCardProps) {
  const href = `/outlets/${code}`;
  const kitchenStyle = getKitchenStyle(name);
  const KitchenIcon = getKitchenIcon(name);

  // Fallback image placeholder
  const FallbackImage = ({ size = "lg" }: { size?: "sm" | "md" | "lg" }) => {
    const iconSizes = { sm: "size-8", md: "size-10", lg: "size-14" };

    return (
      <div
        className="relative size-full overflow-hidden"
        style={{ background: kitchenStyle.gradient }}
      >
        {/* Decorative pattern */}
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23000000' fill-opacity='1' fill-rule='evenodd'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <KitchenIcon
            className={cn(iconSizes[size], kitchenStyle.iconColor)}
            strokeWidth={1.5}
          />
        </div>
      </div>
    );
  };

  if (variant === "horizontal") {
    return (
      <Link
        href={href}
        className={cn(
          "group flex gap-4 rounded-xl border border-border/60 bg-card p-3 transition-all hover:shadow-md hover:-translate-y-0.5",
          !isOpen && "opacity-60",
          className,
        )}
      >
        {/* Image */}
        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={name}
              fill
              sizes="80px"
              className="object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <FallbackImage size="sm" />
          )}
          {!isOpen && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80">
              <span className="text-xs font-medium">Closed</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col justify-center">
          <h3 className="font-semibold leading-tight group-hover:text-primary transition-colors">
            {name}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
            {cuisines.join(" \u2022 ")}
          </p>
          <div className="mt-2 flex items-center gap-2">
            {rating !== undefined && (
              <RatingBadge
                rating={rating}
                reviewCount={reviewCount}
                size="sm"
              />
            )}
            <DeliveryEstimate
              minTime={minDeliveryTime}
              maxTime={maxDeliveryTime}
              variant="compact"
            />
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "compact") {
    return (
      <Link
        href={href}
        className={cn(
          "group block overflow-hidden rounded-xl border border-border/60 bg-card transition-all hover:shadow-md hover:-translate-y-0.5",
          !isOpen && "opacity-60",
          className,
        )}
      >
        {/* Image */}
        <div className="relative overflow-hidden">
          <AspectRatio ratio={4 / 3}>
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={name}
                fill
                sizes="(max-width: 640px) 50vw, 240px"
                className="object-cover transition-transform group-hover:scale-105"
              />
            ) : (
              <FallbackImage size="md" />
            )}
          </AspectRatio>
          {!isOpen && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80">
              <span className="font-medium">Closed</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-3">
          <h3 className="font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-1">
            {name}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground line-clamp-1">
            {cuisines.join(" \u2022 ")}
          </p>
        </div>
      </Link>
    );
  }

  // Default variant
  return (
    <Link
      href={href}
      className={cn(
        "group block overflow-hidden rounded-2xl border border-border/60 bg-card transition-all hover:shadow-lg hover:-translate-y-0.5",
        !isOpen && "opacity-60",
        className,
      )}
    >
      {/* Image */}
      <div className="relative overflow-hidden">
        <AspectRatio ratio={16 / 10}>
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={name}
              fill
              sizes="(max-width: 768px) 90vw, 360px"
              className="object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <FallbackImage size="lg" />
          )}
        </AspectRatio>

        {/* Overlay badges */}
        <div className="absolute left-3 top-3 flex gap-2">
          {isPromoted && (
            <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground shadow-sm">
              Promoted
            </span>
          )}
          {deliveryFee === 0 && (
            <span className="rounded-full bg-green-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Free Delivery
            </span>
          )}
        </div>

        {/* Closed overlay */}
        {!isOpen && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80">
            <span className="rounded-full bg-foreground/10 px-4 py-2 font-medium backdrop-blur-sm">
              Currently Closed
            </span>
          </div>
        )}

        {/* Rating badge (bottom-right of image) */}
        {rating !== undefined && (
          <div className="absolute bottom-3 right-3">
            <RatingBadge rating={rating} reviewCount={reviewCount} size="sm" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-1">
              {name}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
              {cuisines.join(" \u2022 ")}
            </p>
          </div>
        </div>

        {/* Meta info */}
        <div className="mt-3 flex items-center gap-3">
          <DeliveryEstimate
            minTime={minDeliveryTime}
            maxTime={maxDeliveryTime}
            variant="compact"
          />
          {deliveryFee > 0 && <DeliveryFeeBadge fee={deliveryFee} />}
        </div>
      </div>
    </Link>
  );
}
