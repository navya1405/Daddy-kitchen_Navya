"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { KitchenCard } from "@/components/shared/kitchen-card";

interface KitchenData {
  id: string;
  code: string;
  name: string;
  cuisines: string[];
  imageUrl?: string;
  rating?: number;
  reviewCount?: number;
  minDeliveryTime?: number;
  maxDeliveryTime?: number;
  deliveryFee?: number;
  isOpen?: boolean;
  isPromoted?: boolean;
}

interface KitchenGridProps {
  /** Kitchens to display */
  kitchens: KitchenData[];
  /** Section title */
  title?: string;
  /** Show "View all" link */
  showViewAll?: boolean;
  /** "View all" link href */
  viewAllHref?: string;
  /** Layout variant */
  variant?: "grid" | "scroll";
  /** Additional className */
  className?: string;
}

/**
 * KitchenGrid - Responsive grid/scroll of kitchen cards
 * - Mobile: horizontal scroll
 * - Desktop: grid layout
 */
export function KitchenGrid({
  kitchens,
  title = "Kitchens Near You",
  showViewAll = true,
  viewAllHref = "/search",
  variant = "grid",
  className,
}: KitchenGridProps) {
  if (kitchens.length === 0) {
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
            No kitchens available at the moment
          </p>
        </div>
      </section>
    );
  }

  const renderCards = () =>
    kitchens.map((kitchen) => (
      <KitchenCard
        key={kitchen.id}
        id={kitchen.id}
        code={kitchen.code}
        name={kitchen.name}
        cuisines={kitchen.cuisines}
        imageUrl={kitchen.imageUrl}
        rating={kitchen.rating}
        reviewCount={kitchen.reviewCount}
        minDeliveryTime={kitchen.minDeliveryTime}
        maxDeliveryTime={kitchen.maxDeliveryTime}
        deliveryFee={kitchen.deliveryFee}
        isOpen={kitchen.isOpen}
        isPromoted={kitchen.isPromoted}
        variant={variant === "scroll" ? "compact" : "default"}
        className={variant === "scroll" ? "w-64 shrink-0" : ""}
      />
    ));

  if (variant === "scroll") {
    return (
      <section className={cn("", className)}>
        {title && (
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {title}
            </h2>
            {showViewAll && (
              <Button variant="link" size="sm" asChild className="shrink-0">
                <Link href={viewAllHref}>
                  View all
                  <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            )}
          </div>
        )}
        <ScrollArea className="-mx-4 px-4">
          <div className="flex gap-4 pb-4">
            {renderCards()}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </section>
    );
  }

  return (
    <section className={cn("", className)}>
      {title && (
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
      )}
      {/* Responsive: horizontal scroll on mobile, grid on larger screens */}
      <div className="block sm:hidden">
        <ScrollArea className="-mx-4 px-4">
          <div className="flex gap-4 pb-4">
            {kitchens.map((kitchen) => (
              <KitchenCard
                key={kitchen.id}
                id={kitchen.id}
                code={kitchen.code}
                name={kitchen.name}
                cuisines={kitchen.cuisines}
                imageUrl={kitchen.imageUrl}
                rating={kitchen.rating}
                reviewCount={kitchen.reviewCount}
                minDeliveryTime={kitchen.minDeliveryTime}
                maxDeliveryTime={kitchen.maxDeliveryTime}
                deliveryFee={kitchen.deliveryFee}
                isOpen={kitchen.isOpen}
                isPromoted={kitchen.isPromoted}
                variant="compact"
                className="w-64 shrink-0"
              />
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
      <div className="hidden gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {renderCards()}
      </div>
    </section>
  );
}

interface KitchenListItemProps {
  kitchen: KitchenData;
  className?: string;
}

/**
 * KitchenListItem - Horizontal kitchen card for list views
 */
export function KitchenListItem({ kitchen, className }: KitchenListItemProps) {
  return (
    <KitchenCard
      id={kitchen.id}
      code={kitchen.code}
      name={kitchen.name}
      cuisines={kitchen.cuisines}
      imageUrl={kitchen.imageUrl}
      rating={kitchen.rating}
      reviewCount={kitchen.reviewCount}
      minDeliveryTime={kitchen.minDeliveryTime}
      maxDeliveryTime={kitchen.maxDeliveryTime}
      deliveryFee={kitchen.deliveryFee}
      isOpen={kitchen.isOpen}
      isPromoted={kitchen.isPromoted}
      variant="horizontal"
      className={className}
    />
  );
}
