import type { Kitchen, MenuCategory, MenuItem } from "@/lib/public-api";

export type MenuDiet = "veg" | "nonveg";

export type EnrichedMenuItem = MenuItem & {
  kitchen: Kitchen;
  category: MenuCategory;
  sectionId: string;
  diet: MenuDiet;
  rating: number;
  prepMinutes: number;
  isPopular: boolean;
  spicyLevel: 1 | 2 | 3;
};

export type OutletMenuSection = {
  id: string;
  kitchen: Kitchen;
  category: MenuCategory;
  items: EnrichedMenuItem[];
  navLabel: string;
};

export type OutletHeroStats = {
  cuisines: string[];
  rating: number;
  deliveryWindow: string;
  featuredKitchen: string;
  kitchenCount: number;
  itemCount: number;
  priceStartLabel: string | null;
};
