import { createHash } from "node:crypto";

import type { AppRuntimeConfig } from "@repo/config";
import type {
  PublicCatalogHomeDto,
  PublicKitchenDto,
  PublicMenuItemDto,
  PublicOutletMetadataDto,
} from "@repo/shared";

import {
  MOCK_KITCHEN_CATALOG,
  type MockFoodType,
  type MockKitchen,
  type MockMenuItem,
  type MockMenuCategory,
} from "@/lib/mocks/kitchens";

/** Deterministic UUID-shaped id for stable mock payloads (offline / no API). */
function mockUuid(segment: string): string {
  const hash = createHash("sha256").update(`primetime:${segment}`).digest();
  const buf = Uint8Array.from(hash.subarray(0, 16));
  buf[6] = (buf[6]! & 0x0f) | 0x40;
  buf[8] = (buf[8]! & 0x3f) | 0x80;
  const hex = Array.from(buf, (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function mapPublicFoodType(foodType: MockFoodType): PublicMenuItemDto["foodType"] {
  if (foodType === "veg") return "veg";
  if (foodType === "egg") return "contains_egg";
  return "non_veg";
}

function countItems(kitchen: MockKitchen): number {
  return kitchen.categories.reduce(
    (sum, cat) => sum + cat.items.length,
    0,
  );
}

export function buildMockCatalogHome(
  outlet: PublicOutletMetadataDto,
  locale: Pick<AppRuntimeConfig["market"], "currency">,
): PublicCatalogHomeDto {
  const kitchens: PublicKitchenDto[] = MOCK_KITCHEN_CATALOG.map(
    (kitchen, kitchenIndex) => {
      const kitchenId = mockUuid(`kitchen:${outlet.code}:${kitchen.slug}`);
      return {
        id: kitchenId,
        outletId: outlet.id,
        brandId: kitchenId,
        brandCode: kitchen.slug,
        brandName: kitchen.name,
        name: kitchen.name,
        slug: kitchen.slug,
        status: "open",
        sortOrder: kitchenIndex,
        acceptsPreOrders: false,
        menuItemCount: countItems(kitchen),
        categoryCount: kitchen.categories.length,
      };
    },
  );

  const kitchenBySlug = new Map(
    MOCK_KITCHEN_CATALOG.map((kitchen, idx) => [kitchen.slug, kitchens[idx]!]),
  );

  type FlatPick = {
    kitchen: MockKitchen;
    category: MockMenuCategory;
    item: MockMenuItem;
  };

  const flat: FlatPick[] = [];
  for (const kitchen of MOCK_KITCHEN_CATALOG) {
    for (const category of kitchen.categories) {
      for (const item of category.items) {
        flat.push({ kitchen, category, item });
      }
    }
  }

  const picks = flat.slice(0, 3);
  let sortOrder = 0;
  const featuredItems: PublicMenuItemDto[] = picks.map(({ kitchen, category, item }) => {
    const kDto = kitchenBySlug.get(kitchen.slug)!;
    const categoryId = mockUuid(`cat:${outlet.code}:${kitchen.slug}:${category.slug}`);
    return {
      id: mockUuid(`item:${outlet.code}:${item.id}`),
      kitchenId: kDto.id,
      brandId: kDto.brandId,
      categoryId,
      categoryName: category.name,
      name: item.name,
      slug: `${kitchen.slug}-${item.id}`,
      description: item.description,
      imageUrl: item.imageUrl,
      priceMinor: item.priceMinor,
      currencyCode: locale.currency,
      foodType: mapPublicFoodType(item.foodType),
      allergens: [],
      dietaryTags: item.dietaryTags ?? [],
      isDeliveryAvailable: true,
      isPickupAvailable: true,
      isWalkInAvailable: true,
      isPreOrderOnly: false,
      preOrderMode: null,
      availableFromDate: null,
      availableToDate: null,
      sortOrder: sortOrder++,
    };
  });

  return {
    outlet,
    kitchens,
    featuredItems,
  };
}
