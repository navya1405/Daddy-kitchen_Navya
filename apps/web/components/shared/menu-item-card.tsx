"use client";

import * as React from "react";
import Image from "next/image";
import { Leaf, Drumstick } from "lucide-react";
import { cn } from "@/lib/utils";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { PriceDisplay, DiscountBadge } from "./price-display";
import { RatingStars } from "./rating-badge";
import { QuantityStepper, AddToCartButton } from "./quantity-stepper";

interface MenuItemCardProps {
  /** Unique item identifier */
  id: string;
  /** Item name */
  name: string;
  /** Item description */
  description?: string;
  /** Price in smallest currency unit */
  price: number;
  /** Original price for discount display */
  originalPrice?: number;
  /** Image URL */
  imageUrl?: string;
  /** Is vegetarian */
  isVeg?: boolean;
  /** Rating (0-5) */
  rating?: number;
  /** Is item available */
  isAvailable?: boolean;
  /** Is bestseller */
  isBestseller?: boolean;
  /** Current quantity in cart */
  quantity?: number;
  /** Callback when quantity changes */
  onQuantityChange?: (quantity: number) => void;
  /** Callback when item is clicked (for details) */
  onItemClick?: () => void;
  /** Variant style */
  variant?: "default" | "compact" | "horizontal";
  /** Additional className */
  className?: string;
}

/**
 * MenuItemCard - Food item card with add-to-cart functionality
 */
export function MenuItemCard({
  id,
  name,
  description,
  price,
  originalPrice,
  imageUrl,
  isVeg = true,
  rating,
  isAvailable = true,
  isBestseller = false,
  quantity = 0,
  onQuantityChange,
  onItemClick,
  variant = "default",
  className,
}: MenuItemCardProps) {
  const hasDiscount = originalPrice && originalPrice > price;
  const discountPercentage = hasDiscount
    ? Math.round(((originalPrice - price) / originalPrice) * 100)
    : 0;

  const handleAdd = () => {
    onQuantityChange?.(1);
  };

  const handleQuantityChange = (newQuantity: number) => {
    onQuantityChange?.(newQuantity);
  };

  const VegIcon = isVeg ? Leaf : Drumstick;
  const vegColor = isVeg ? "text-accent" : "text-red-600";

  if (variant === "horizontal") {
    return (
      <div
        className={cn(
          "group flex gap-4 rounded-xl border border-outline-ghost bg-card p-3",
          !isAvailable && "opacity-60",
          className,
        )}
      >
        {/* Content */}
        <div className="flex flex-1 flex-col">
          {/* Badges row */}
          <div className="mb-2 flex items-center gap-2">
            <VegIcon className={cn("size-4", vegColor)} />
            {isBestseller && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[0.625rem] font-semibold text-amber-700">
                Bestseller
              </span>
            )}
          </div>

          {/* Name & description */}
          <button
            type="button"
            onClick={onItemClick}
            className="text-left"
            disabled={!onItemClick}
          >
            <h4 className="font-semibold leading-tight">{name}</h4>
            {description && (
              <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                {description}
              </p>
            )}
          </button>

          {/* Price & rating */}
          <div className="mt-2 flex items-center gap-3">
            <PriceDisplay
              price={price}
              originalPrice={originalPrice}
              size="sm"
            />
            {rating !== undefined && <RatingStars rating={rating} size="sm" />}
          </div>
        </div>

        {/* Image & add button */}
        <div className="relative flex flex-col items-center">
          {imageUrl && (
            <button
              type="button"
              onClick={onItemClick}
              className="relative size-24 overflow-hidden rounded-lg"
              disabled={!onItemClick}
            >
              <Image
                src={imageUrl}
                alt={name}
                fill
                sizes="96px"
                className="object-cover transition-transform group-hover:scale-105"
              />
              {hasDiscount && (
                <div className="absolute left-1 top-1">
                  <DiscountBadge percentage={discountPercentage} />
                </div>
              )}
            </button>
          )}

          {/* Add to cart */}
          <div className={cn("mt-2", imageUrl && "-mt-4")}>
            {isAvailable ? (
              quantity > 0 ? (
                <QuantityStepper
                  value={quantity}
                  onChange={handleQuantityChange}
                  size="sm"
                  showDeleteAtOne
                />
              ) : (
                <AddToCartButton onAdd={handleAdd} size="sm" />
              )
            ) : (
              <span className="text-xs text-muted-foreground">Unavailable</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div
        className={cn(
          "group flex items-center gap-3 rounded-lg border border-outline-ghost bg-card p-2",
          !isAvailable && "opacity-60",
          className,
        )}
      >
        <VegIcon className={cn("size-4 shrink-0", vegColor)} />
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-sm font-medium">{name}</h4>
          <PriceDisplay price={price} size="sm" />
        </div>
        {isAvailable ? (
          quantity > 0 ? (
            <QuantityStepper
              value={quantity}
              onChange={handleQuantityChange}
              size="sm"
              showDeleteAtOne
            />
          ) : (
            <AddToCartButton onAdd={handleAdd} size="sm" />
          )
        ) : (
          <span className="text-xs text-muted-foreground">N/A</span>
        )}
      </div>
    );
  }

  // Default variant - card with image on top
  return (
    <div
      className={cn(
        "group overflow-hidden rounded-xl border border-outline-ghost bg-card",
        !isAvailable && "opacity-60",
        className,
      )}
    >
      {/* Image */}
      {imageUrl && (
        <button
          type="button"
          onClick={onItemClick}
          className="relative block w-full overflow-hidden"
          disabled={!onItemClick}
        >
          <AspectRatio ratio={4 / 3}>
            <Image
              src={imageUrl}
              alt={name}
              fill
              sizes="(max-width: 640px) 50vw, 300px"
              className="object-cover transition-transform group-hover:scale-105"
            />
          </AspectRatio>

          {/* Badges */}
          <div className="absolute left-2 top-2 flex flex-col gap-1">
            {isBestseller && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[0.625rem] font-semibold text-amber-700">
                Bestseller
              </span>
            )}
            {hasDiscount && <DiscountBadge percentage={discountPercentage} />}
          </div>

          {/* Veg indicator */}
          <div className="absolute right-2 top-2">
            <div className="rounded-full bg-background/90 p-1">
              <VegIcon className={cn("size-4", vegColor)} />
            </div>
          </div>
        </button>
      )}

      {/* Content */}
      <div className="p-3">
        {!imageUrl && (
          <div className="mb-2 flex items-center gap-2">
            <VegIcon className={cn("size-4", vegColor)} />
            {isBestseller && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[0.625rem] font-semibold text-amber-700">
                Bestseller
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onItemClick}
          className="text-left"
          disabled={!onItemClick}
        >
          <h4 className="font-semibold leading-tight">{name}</h4>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
              {description}
            </p>
          )}
        </button>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PriceDisplay
              price={price}
              originalPrice={originalPrice}
              size="sm"
            />
            {rating !== undefined && <RatingStars rating={rating} size="sm" />}
          </div>

          {isAvailable ? (
            quantity > 0 ? (
              <QuantityStepper
                value={quantity}
                onChange={handleQuantityChange}
                size="sm"
                showDeleteAtOne
              />
            ) : (
              <AddToCartButton onAdd={handleAdd} size="sm" />
            )
          ) : (
            <span className="text-xs text-muted-foreground">Unavailable</span>
          )}
        </div>
      </div>
    </div>
  );
}
