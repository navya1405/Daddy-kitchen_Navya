import { formatMoney } from "@/lib/money";
import type { Kitchen, MenuCategory, OutletMenu } from "@/lib/public-api";

import type {
  EnrichedMenuItem,
  MenuDiet,
  OutletHeroStats,
  OutletMenuSection,
} from "./types";

function hashString(value: string) {
  let hash = 0;

  for (const character of value) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }

  return hash;
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function inferDiet(name: string, description: string | null): MenuDiet {
  const text = `${name} ${description ?? ""}`.toLowerCase();

  return /(chicken|meat|mutton|beef|fish|prawn|shrimp|egg)/.test(text)
    ? "nonveg"
    : "veg";
}

function inferCuisine(kitchenName: string) {
  return kitchenName.replace(/\s*kitchen\s*/i, "").trim() || kitchenName;
}

function inferSpiceLevel(itemName: string) {
  const text = itemName.toLowerCase();

  if (/(peri|masala|spicy|smoky|tandoor)/.test(text)) {
    return 3 as const;
  }

  if (/(bbq|teriyaki|loaded|butter)/.test(text)) {
    return 2 as const;
  }

  return 1 as const;
}

function buildSectionId(kitchen: Kitchen, category: MenuCategory) {
  return `${slugify(kitchen.slug || kitchen.name)}-${slugify(category.slug || category.name)}`;
}

export function buildOutletSections(
  outletMenu: OutletMenu,
): OutletMenuSection[] {
  return outletMenu.kitchens.flatMap((kitchen) =>
    kitchen.categories.map((category, categoryIndex) => {
      const items = category.menuItems.map((item, itemIndex) => {
        const baseHash = hashString(item.id);

        return {
          ...item,
          kitchen,
          category,
          sectionId: buildSectionId(kitchen, category),
          diet: inferDiet(item.name, item.description),
          rating: Number((4.1 + (baseHash % 8) * 0.1).toFixed(1)),
          prepMinutes: 16 + (baseHash % 13),
          isPopular: itemIndex === 0 || baseHash % 5 === 0,
          spicyLevel: inferSpiceLevel(item.name),
        } satisfies EnrichedMenuItem;
      });

      return {
        id: buildSectionId(kitchen, category),
        kitchen,
        category,
        items,
        navLabel:
          outletMenu.kitchens.length > 1 && categoryIndex === 0
            ? `${category.name}`
            : category.name,
      } satisfies OutletMenuSection;
    }),
  );
}

export function buildHeroStats(
  outletMenu: OutletMenu,
  locale: string,
): OutletHeroStats {
  const sections = buildOutletSections(outletMenu);
  const items = sections.flatMap((section) => section.items);
  const rating =
    items.reduce((sum, item) => sum + item.rating, 0) /
    Math.max(items.length, 1);
  const prepTimes = items.map((item) => item.prepMinutes);
  const cuisines = Array.from(
    new Set(outletMenu.kitchens.map((kitchen) => inferCuisine(kitchen.name))),
  );
  const cheapestItem = items.reduce<EnrichedMenuItem | null>((lowest, item) => {
    if (!lowest || item.priceMinor < lowest.priceMinor) {
      return item;
    }

    return lowest;
  }, null);
  const kitchenVolumes = new Map<string, number>();

  for (const section of sections) {
    kitchenVolumes.set(
      section.kitchen.id,
      (kitchenVolumes.get(section.kitchen.id) ?? 0) + section.items.length,
    );
  }

  const busiestKitchen =
    outletMenu.kitchens
      .slice()
      .sort(
        (left, right) =>
          (kitchenVolumes.get(right.id) ?? 0) -
          (kitchenVolumes.get(left.id) ?? 0),
      )[0]?.name ?? outletMenu.outlet.name;

  return {
    cuisines,
    rating: Number(rating.toFixed(1)),
    deliveryWindow: `${Math.max(Math.min(...prepTimes) - 4, 14)}-${Math.max(...prepTimes) + 6} min`,
    featuredKitchen: busiestKitchen,
    kitchenCount: outletMenu.kitchens.length,
    itemCount: items.length,
    priceStartLabel: cheapestItem
      ? formatMoney(cheapestItem.priceMinor, cheapestItem.currency, locale)
      : null,
  };
}
