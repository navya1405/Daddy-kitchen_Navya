"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, ChefHat, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { PriceDisplay } from "@/components/shared/price-display";

interface DishData {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency?: string;
  imageUrl?: string;
  kitchenName: string;
  outletCode: string;
  deliveryTime?: string;
  isVeg?: boolean;
  isBestseller?: boolean;
}

interface PopularDishesProps {
  /** Dishes to display */
  dishes: DishData[];
  /** Section title */
  title?: string;
  /** Show "View all" link */
  showViewAll?: boolean;
  /** "View all" link href */
  viewAllHref?: string;
  /** Callback when add to cart is clicked */
  onAddToCart?: (dish: DishData) => void;
  /** Additional className */
  className?: string;
}

/**
 * VegBadge - Indian-style veg/non-veg indicator
 */
function VegBadge({ isVeg, size = "md" }: { isVeg: boolean; size?: "sm" | "md" }) {
  const sizes = {
    sm: { outer: "size-4", inner: "size-2" },
    md: { outer: "size-5", inner: "size-2.5" },
  };
  const s = sizes[size];

  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-sm border-2",
        s.outer,
        isVeg ? "border-green-600 bg-white" : "border-red-600 bg-white"
      )}
      title={isVeg ? "Vegetarian" : "Non-vegetarian"}
    >
      <div
        className={cn(
          "rounded-full",
          s.inner,
          isVeg ? "bg-green-600" : "bg-red-600"
        )}
      />
    </div>
  );
}

/**
 * PopularDishes - Featured dishes section with add-to-cart quick action
 */
export function PopularDishes({
  dishes,
  title = "Popular Dishes",
  showViewAll = true,
  viewAllHref = "/search",
  onAddToCart,
  className,
}: PopularDishesProps) {
  if (dishes.length === 0) {
    return (
      <section className={cn("", className)}>
        {title && (
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {title}
            </h2>
          </div>
        )}
        <div className="rounded-xl border border-dashed border-border bg-muted/30 px-6 py-12 text-center">
          <p className="text-muted-foreground">
            Featured dishes coming soon
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className={cn("", className)}>
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h2>
        {showViewAll && (
          <Button variant="link" asChild className="shrink-0">
            <Link href={viewAllHref}>
              View all
              <ArrowRight className="ml-1 size-4" />
            </Link>
          </Button>
        )}
      </div>

      {/* Mobile: horizontal scroll */}
      <div className="block md:hidden">
        <ScrollArea className="-mx-4 px-4">
          <div className="flex gap-4 pb-4">
            {dishes.map((dish) => (
              <DishCard
                key={dish.id}
                dish={dish}
                onAddToCart={onAddToCart}
                className="w-72 shrink-0"
              />
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Tablet/Desktop: grid */}
      <div className="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-3">
        {dishes.map((dish) => (
          <DishCard key={dish.id} dish={dish} onAddToCart={onAddToCart} />
        ))}
      </div>
    </section>
  );
}

interface DishCardProps {
  dish: DishData;
  onAddToCart?: (dish: DishData) => void;
  className?: string;
}

/**
 * DishCard - Individual dish card with quick add
 */
function DishCard({ dish, onAddToCart, className }: DishCardProps) {
  return (
    <article
      className={cn(
        "group overflow-hidden rounded-xl border border-border/60 bg-card transition-all hover:shadow-lg hover:-translate-y-0.5",
        className
      )}
    >
      {/* Image with overlay */}
      <Link href={`/outlets/${dish.outletCode}`} className="block relative">
        <AspectRatio ratio={16 / 9}>
          {dish.imageUrl ? (
            <img
              src={dish.imageUrl}
              alt={dish.name}
              className="size-full object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="relative size-full overflow-hidden">
              {/* Decorative food pattern background */}
              <div
                className="absolute inset-0"
                style={{
                  background: "linear-gradient(135deg, #fef3c7 0%, #fed7aa 50%, #fecaca 100%)",
                }}
              />
              {/* Pattern overlay */}
              <div
                className="absolute inset-0 opacity-[0.15]"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <ChefHat className="size-12 text-primary/25" strokeWidth={1.5} />
              </div>
            </div>
          )}
        </AspectRatio>

        {/* Badges */}
        <div className="absolute left-3 top-3 flex items-center gap-2">
          {dish.isVeg !== undefined && (
            <VegBadge isVeg={dish.isVeg} size="md" />
          )}
          {dish.isBestseller && (
            <span className="rounded bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
              Bestseller
            </span>
          )}
        </div>
      </Link>

      {/* Content */}
      <div className="p-4">
        <Link href={`/outlets/${dish.outletCode}`}>
          <h3 className="font-semibold leading-tight text-foreground group-hover:text-primary transition-colors">
            {dish.name}
          </h3>
        </Link>

        {dish.description && (
          <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2">
            {dish.description}
          </p>
        )}

        {/* Meta */}
        <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ChefHat className="size-3.5" />
            {dish.kitchenName}
          </span>
          {dish.deliveryTime && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {dish.deliveryTime}
            </span>
          )}
        </div>

        {/* Price & Add button */}
        <div className="mt-4 flex items-center justify-between">
          <PriceDisplay price={dish.price} size="lg" />
          <Button
            size="sm"
            className="gap-1.5 font-semibold"
            onClick={() => onAddToCart?.(dish)}
            asChild={!onAddToCart}
          >
            {onAddToCart ? (
              <>
                <Plus className="size-4" />
                Add
              </>
            ) : (
              <Link href={`/outlets/${dish.outletCode}`}>
                <Plus className="size-4" />
                Add
              </Link>
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}

/**
 * DishCardHorizontal - Compact horizontal dish card for lists
 */
export function DishCardHorizontal({
  dish,
  onAddToCart,
  className,
}: DishCardProps) {
  return (
    <article
      className={cn(
        "group flex gap-4 rounded-xl border border-border/60 bg-card p-3 transition-all hover:shadow-md",
        className
      )}
    >
      {/* Image */}
      <Link
        href={`/outlets/${dish.outletCode}`}
        className="relative size-20 shrink-0 overflow-hidden rounded-lg"
      >
        {dish.imageUrl ? (
          <img
            src={dish.imageUrl}
            alt={dish.name}
            className="size-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div
            className="flex size-full items-center justify-center"
            style={{ background: "linear-gradient(135deg, #fef3c7 0%, #fed7aa 100%)" }}
          >
            <ChefHat className="size-6 text-primary/30" />
          </div>
        )}
        {dish.isVeg !== undefined && (
          <div className="absolute left-1 top-1">
            <VegBadge isVeg={dish.isVeg} size="sm" />
          </div>
        )}
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between">
        <div>
          <Link href={`/outlets/${dish.outletCode}`}>
            <h4 className="font-semibold leading-tight group-hover:text-primary line-clamp-1">
              {dish.name}
            </h4>
          </Link>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {dish.kitchenName}
          </p>
        </div>

        <div className="flex items-center justify-between">
          <PriceDisplay price={dish.price} size="sm" />
          <Button
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => onAddToCart?.(dish)}
          >
            <Plus className="size-3" />
          </Button>
        </div>
      </div>
    </article>
  );
}
