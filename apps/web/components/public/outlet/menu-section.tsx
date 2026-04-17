"use client";

import { Badge } from "@/components/ui/badge";

import type { EnrichedMenuItem, OutletMenuSection } from "./types";
import { MenuItemCard } from "./menu-item-card";

type MenuSectionProps = {
  section: OutletMenuSection;
  locale: string;
  outletCode: string;
  outletName: string;
  onOpenDetail: (item: EnrichedMenuItem) => void;
};

export function MenuSection({
  section,
  locale,
  outletCode,
  outletName,
  onOpenDetail,
}: MenuSectionProps) {
  return (
    <section id={section.id} className="scroll-mt-40">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">
              {section.category.name}
            </h2>
            <Badge variant="outline" className="rounded-full">
              {section.items.length} items
            </Badge>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            From {section.kitchen.name}
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {section.items.map((item) => (
          <MenuItemCard
            key={item.id}
            item={item}
            locale={locale}
            outletCode={outletCode}
            outletName={outletName}
            onOpenDetail={onOpenDetail}
          />
        ))}
      </div>
    </section>
  );
}
