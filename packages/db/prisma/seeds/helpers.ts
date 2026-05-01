import type { MenuItemFoodType } from "@prisma/client";

import type { SeedMarket, SeedMockFoodType } from "./types";

const MARKET_PRICE_MULTIPLIER: Record<SeedMarket, number> = {
  UK: 1,
  IN: 20,
};

export const DEFAULT_OPERATING_HOURS = {
  monday: ["08:00-22:30"],
  tuesday: ["08:00-22:30"],
  wednesday: ["08:00-22:30"],
  thursday: ["08:00-22:30"],
  friday: ["08:00-23:00"],
  saturday: ["08:00-23:00"],
  sunday: ["08:00-22:00"],
} as const;

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getMarket(): SeedMarket {
  const market = process.env.APP_MARKET?.toUpperCase();

  if (market === "UK" || market === "IN") {
    return market;
  }

  throw new Error("APP_MARKET must be set to UK or IN before running seed.");
}

export function getCurrencyCode(market: SeedMarket): string {
  return market === "UK" ? "GBP" : "INR";
}

export function mapFoodType(foodType: SeedMockFoodType): MenuItemFoodType {
  switch (foodType) {
    case "egg":
      return "contains_egg";
    case "non-veg":
      return "non_veg";
    default:
      return "veg";
  }
}

export function scalePriceMinor(
  priceMinor: number,
  market: SeedMarket,
): number {
  return priceMinor * MARKET_PRICE_MULTIPLIER[market];
}

export function buildStationCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
}

export function buildCategoryDescription(
  kitchenName: string,
  categoryName: string,
): string {
  return `${categoryName} prepared fresh from ${kitchenName}.`;
}

export function buildAllergens(foodType: SeedMockFoodType): string[] {
  return foodType === "egg" ? ["egg"] : [];
}
