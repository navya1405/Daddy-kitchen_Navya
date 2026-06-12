"use client";

import { Flame, Leaf, SlidersHorizontal, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { MenuDiet } from "./types";

type MenuFiltersProps = {
  diet: MenuDiet | "all";
  topRatedOnly: boolean;
  onDietChange: (diet: MenuDiet | "all") => void;
  onToggleTopRated: () => void;
  onReset: () => void;
  hasActiveFilters: boolean;
};

export function MenuFilters({
  diet,
  topRatedOnly,
  onDietChange,
  onToggleTopRated,
  onReset,
  hasActiveFilters,
}: MenuFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="secondary" className="rounded-full px-3 py-1">
        <SlidersHorizontal className="mr-1" />
        Filters
      </Badge>

      <Button
        variant={diet === "all" ? "default" : "outline"}
        size="sm"
        onClick={() => onDietChange("all")}
        className="rounded-full"
      >
        All
      </Button>

      <Button
        variant={diet === "veg" ? "default" : "outline"}
        size="sm"
        onClick={() => onDietChange("veg")}
        className={cn(
          "rounded-full",
          diet === "veg" &&
            "bg-accent text-accent-foreground hover:bg-accent/90",
        )}
      >
        <Leaf data-icon="inline-start" />
        Veg
      </Button>

      <Button
        variant={diet === "nonveg" ? "default" : "outline"}
        size="sm"
        onClick={() => onDietChange("nonveg")}
        className="rounded-full"
      >
        <Flame data-icon="inline-start" />
        Non-veg
      </Button>

      <Button
        variant={topRatedOnly ? "default" : "outline"}
        size="sm"
        onClick={onToggleTopRated}
        className="rounded-full"
      >
        <Sparkles data-icon="inline-start" />
        Rating 4.5+
      </Button>

      {hasActiveFilters ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="rounded-full"
        >
          Reset
        </Button>
      ) : null}
    </div>
  );
}
