"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Flame,
  Moon,
  Soup,
  Salad,
  Cookie,
  Coffee,
  Pizza,
  Sandwich,
  UtensilsCrossed,
  Cherry,
  IceCream,
  Beef,
  Fish,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface CategoryChipsProps {
  /** List of category names */
  categories: string[];
  /** Currently selected category */
  selected?: string;
  /** Style variant */
  variant?: "default" | "hero" | "outline";
  /** Callback when a category is selected */
  onSelect?: (category: string) => void;
  /** Use links instead of buttons */
  asLinks?: boolean;
  /** Additional className */
  className?: string;
}

/**
 * CategoryChips - Scrollable category pills/chips for quick filtering
 */
export function CategoryChips({
  categories,
  selected,
  variant = "default",
  onSelect,
  asLinks = false,
  className,
}: CategoryChipsProps) {
  if (categories.length === 0) return null;

  const chipBaseStyles = cn(
    "inline-flex items-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  );

  const getChipStyles = (isSelected: boolean) => {
    switch (variant) {
      case "hero":
        return cn(
          chipBaseStyles,
          isSelected
            ? "bg-white text-primary shadow-md"
            : "bg-white/20 text-white hover:bg-white/30",
        );
      case "outline":
        return cn(
          chipBaseStyles,
          isSelected
            ? "border-2 border-primary bg-primary/5 text-primary"
            : "border border-border bg-background text-foreground hover:border-primary/50 hover:bg-muted",
        );
      default:
        return cn(
          chipBaseStyles,
          isSelected
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground",
        );
    }
  };

  const renderChip = (category: string) => {
    const isSelected = selected === category;
    const chipStyles = getChipStyles(isSelected);

    if (asLinks) {
      return (
        <Link
          key={category}
          href={`/search?category=${encodeURIComponent(category)}`}
          className={chipStyles}
        >
          {category}
        </Link>
      );
    }

    return (
      <button
        key={category}
        type="button"
        onClick={() => onSelect?.(category)}
        className={chipStyles}
        aria-pressed={isSelected}
      >
        {category}
      </button>
    );
  };

  return (
    <ScrollArea className={cn("w-full", className)}>
      <div className="flex gap-2 pb-2">{categories.map(renderChip)}</div>
      <ScrollBar orientation="horizontal" className="invisible" />
    </ScrollArea>
  );
}

// Category icon mapping with Lucide icons
const categoryIconMap: Record<
  string,
  { icon: LucideIcon; color: string; bg: string }
> = {
  "Street Bites": {
    icon: Sandwich,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  "Rice Bowls": { icon: Soup, color: "text-primary-600", bg: "bg-primary-50" },
  "Noodle Bowls": { icon: Soup, color: "text-red-600", bg: "bg-red-50" },
  Curries: { icon: Flame, color: "text-primary-600", bg: "bg-primary-50" },
  Tandoor: { icon: Flame, color: "text-red-600", bg: "bg-red-50" },
  "Late Night Snacks": {
    icon: Moon,
    color: "text-indigo-600",
    bg: "bg-indigo-50",
  },
  Biryani: { icon: Soup, color: "text-amber-600", bg: "bg-amber-50" },
  Pizza: { icon: Pizza, color: "text-red-600", bg: "bg-red-50" },
  Burgers: { icon: Beef, color: "text-amber-700", bg: "bg-amber-50" },
  Desserts: { icon: IceCream, color: "text-pink-600", bg: "bg-pink-50" },
  Drinks: { icon: Coffee, color: "text-amber-700", bg: "bg-amber-50" },
  Salads: { icon: Salad, color: "text-green-600", bg: "bg-green-50" },
  Seafood: { icon: Fish, color: "text-blue-600", bg: "bg-blue-50" },
  Breakfast: { icon: Wheat, color: "text-amber-600", bg: "bg-amber-50" },
  Healthy: { icon: Cherry, color: "text-green-600", bg: "bg-green-50" },
  Snacks: { icon: Cookie, color: "text-amber-600", bg: "bg-amber-50" },
};

const defaultCategoryStyle = {
  icon: UtensilsCrossed,
  color: "text-primary",
  bg: "bg-primary/10",
};

interface CategoryCardProps {
  /** Category name */
  name: string;
  /** Image URL */
  imageUrl?: string;
  /** Number of items in category */
  itemCount?: number;
  /** Additional className */
  className?: string;
}

/**
 * CategoryCard - Visual category card with icon for browsing
 */
export function CategoryCard({
  name,
  imageUrl,
  itemCount,
  className,
}: CategoryCardProps) {
  const style = categoryIconMap[name] || defaultCategoryStyle;
  const Icon = style.icon;

  return (
    <Link
      href={`/search?category=${encodeURIComponent(name)}`}
      className={cn(
        "group flex flex-col items-center gap-3 rounded-xl border border-border/50 bg-card p-4 transition-all",
        "hover:border-primary/30 hover:shadow-md hover:-translate-y-0.5",
        className,
      )}
    >
      {imageUrl ? (
        <div className="relative size-14 overflow-hidden rounded-xl">
          <Image
            src={imageUrl}
            alt={name}
            fill
            sizes="56px"
            className="object-cover transition-transform group-hover:scale-105"
          />
        </div>
      ) : (
        <div
          className={cn(
            "flex size-14 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
            style.bg,
          )}
        >
          <Icon className={cn("size-7", style.color)} strokeWidth={1.5} />
        </div>
      )}
      <div className="text-center">
        <p className="font-medium text-sm leading-tight">{name}</p>
        {itemCount !== undefined && (
          <p className="mt-1 text-xs text-muted-foreground">
            {itemCount} items
          </p>
        )}
      </div>
    </Link>
  );
}

interface CategoryGridProps {
  /** Categories to display */
  categories: Array<{
    name: string;
    imageUrl?: string;
    itemCount?: number;
  }>;
  /** Additional className */
  className?: string;
}

/**
 * CategoryGrid - Grid of category cards for home page
 */
export function CategoryGrid({ categories, className }: CategoryGridProps) {
  if (categories.length === 0) return null;

  return (
    <div
      className={cn(
        "grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8",
        className,
      )}
    >
      {categories.map((category) => (
        <CategoryCard key={category.name} {...category} />
      ))}
    </div>
  );
}
