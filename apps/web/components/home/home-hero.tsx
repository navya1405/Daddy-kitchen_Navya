"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { SearchBar } from "./search-bar";
import { CategoryChips } from "./category-chips";

interface HomeHeroProps {
  /** User's location name */
  location?: string;
  /** Categories to display as chips */
  categories?: string[];
  /** Callback when category is selected */
  onCategorySelect?: (category: string) => void;
  /** Additional className */
  className?: string;
}

/**
 * HomeHero - Hero section with welcome message, search, and quick categories
 */
export function HomeHero({
  location = "Select location",
  categories = [],
  onCategorySelect,
  className,
}: HomeHeroProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden bg-gradient-to-br from-primary via-primary/90 to-orange-400",
        className
      )}
    >
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -right-24 -top-24 size-64 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 size-80 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute right-1/4 top-1/3 size-48 rounded-full bg-accent/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        {/* Location indicator - mobile only */}
        <button className="mb-6 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm text-white/90 backdrop-blur-sm transition-colors hover:bg-white/20 lg:hidden">
          <MapPin className="size-4" />
          <span className="max-w-32 truncate">{location}</span>
        </button>

        {/* Headline */}
        <div className="max-w-2xl">
          <p className="mb-3 text-sm font-medium tracking-wide text-white/70 sm:text-base">
            Home-cooked goodness, delivered
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            What are you craving today?
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-white/80 sm:text-lg">
            Multiple kitchens, one order. Fresh meals crafted with care and
            delivered to your door.
          </p>
        </div>

        {/* Search bar */}
        <div className="mt-8 max-w-2xl">
          <SearchBar variant="hero" placeholder="Search for dishes, kitchens..." />
        </div>

        {/* Category chips - visible on desktop */}
        {categories.length > 0 && (
          <div className="mt-6 hidden sm:block">
            <p className="mb-3 text-sm font-medium text-white/60">
              Popular categories
            </p>
            <CategoryChips
              categories={categories}
              variant="hero"
              onSelect={onCategorySelect}
            />
          </div>
        )}
      </div>
    </section>
  );
}
