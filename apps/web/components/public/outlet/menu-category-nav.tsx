"use client";

import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { OutletMenuSection } from "./types";

type MenuCategoryNavProps = {
  query: string;
  onQueryChange: (value: string) => void;
  sections: OutletMenuSection[];
  activeSectionId: string | null;
  resultCount: number;
  onSelectSection: (sectionId: string) => void;
};

export function MenuCategoryNav({
  query,
  onQueryChange,
  sections,
  activeSectionId,
  resultCount,
  onSelectSection,
}: MenuCategoryNavProps) {
  return (
    <div className="grid gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search dishes, kitchens, or ingredients"
          className="h-12 rounded-full border-border/70 bg-background pl-11 pr-4 text-sm shadow-sm"
          aria-label="Search within menu"
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {resultCount} results
        </p>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {sections.map((section) => {
          const isActive = activeSectionId === section.id;

          return (
            <Button
              key={section.id}
              variant={isActive ? "default" : "outline"}
              size="sm"
              onClick={() => onSelectSection(section.id)}
              className={cn(
                "rounded-full",
                !isActive && "bg-background/90",
              )}
            >
              {section.navLabel}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
