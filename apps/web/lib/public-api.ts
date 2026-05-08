import type { AppRuntimeConfig } from "@repo/config";
import {
  apiErrorSchema,
  PublicCategoryDtoSchema,
  PublicCatalogHomeDtoSchema,
  PublicMenuItemDtoSchema,
  PublicOutletMetadataDtoSchema,
  type PublicCategoryDto,
  type PublicCatalogHomeDto,
  type PublicFulfillmentType,
  type PublicKitchenDto,
  type PublicMenuItemDto,
  type PublicOrderTiming,
  type PublicOutletMetadataDto,
} from "@repo/shared";
import { z } from "zod";

import { MOCK_KITCHEN_CATALOG } from "@/lib/mocks/kitchens";
import { buildMockCatalogHome } from "@/lib/mocks/mock-catalog-home";
import type { MarketCode } from "@/lib/mocks/markets";
import { MOCK_FALLBACK_OUTLETS_BY_MARKET } from "@/lib/mocks/outlets";
import { isValidPreorderDateParam } from "@/lib/pre-order-schedule";

const FALLBACK_DISH_IMAGE = "/images/signature-bowl.jpg";

function findMockOutlet(
  market: MarketCode,
  outletCode: string,
): PublicOutletMetadataDto | null {
  const needle = outletCode.trim().toLowerCase();
  if (!needle) return null;
  const list = MOCK_FALLBACK_OUTLETS_BY_MARKET[market];
  return list.find((o) => o.code.toLowerCase() === needle) ?? null;
}

function mapFoodType(
  value: PublicMenuItemDto["foodType"],
): MenuItemFoodType {
  if (value === "veg") return "veg";
  if (value === "contains_egg") return "egg";
  return "non-veg";
}

type PublicRuntimeConfig = Pick<AppRuntimeConfig, "market">;

type PublicApiRuntimeConfig = Pick<
  AppRuntimeConfig,
  "apiBasePath" | "market" | "publicApiUrl"
>;

type Outlet = PublicOutletMetadataDto;

type MarketSnapshot = {
  currency: string;
  taxMode: "VAT" | "GST";
  paymentProvider: "stripe" | "razorpay";
};

type MenuItemFoodType = "veg" | "non-veg" | "egg";

type MenuItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceMinor: number;
  currency: string;
  /** Public dish photo (catalog / CDN). */
  imageUrl: string;
  foodType?: MenuItemFoodType;
  dietaryTags?: string[];
  calories?: number;
  offerLabel?: string;
};

type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  menuItems: MenuItem[];
};

type Kitchen = {
  id: string;
  name: string;
  slug: string;
  categories: MenuCategory[];
};

type OutletMenu = {
  outlet: {
    id: string;
    code: string;
    name: string;
    city: string;
  };
  kitchens: Kitchen[];
  market: MarketSnapshot;
};

type OrderDetails = {
  order: {
    id: string;
    orderNumber: string;
    status: "placed" | "preparing" | "ready" | "completed";
    guestName: string;
    currency: string;
    taxLabel: "VAT" | "GST";
    paymentProvider: "stripe" | "razorpay";
    subtotalMinor: number;
    taxMinor: number;
    totalMinor: number;
    createdAt: string;
  };
  outlet: {
    id: string;
    code: string;
    name: string;
    city: string;
  };
  kitchensInvolved: Array<{ id: string; name: string }>;
  items: Array<{
    id: string;
    menuItemName: string;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
    kitchen: {
      id: string;
      name: string;
    };
  }>;
};

export type {
  Outlet,
  OutletMenu,
  Kitchen,
  MarketSnapshot,
  MenuCategory,
  MenuItem,
  MenuItemFoodType,
  OrderDetails,
};

function createOutletMenu(
  runtime: PublicRuntimeConfig,
  outlet: Outlet,
): OutletMenu {
  return {
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
      city: outlet.city ?? outlet.address ?? runtime.market.market,
    },
    kitchens: MOCK_KITCHEN_CATALOG.map((kitchen) => ({
      id: `${outlet.code}-${kitchen.id}`,
      name: kitchen.name,
      slug: kitchen.slug,
      categories: kitchen.categories.map((category) => ({
        id: `${outlet.code}-${category.id}`,
        name: category.name,
        slug: category.slug,
        menuItems: category.items.map((item) => ({
          id: `${outlet.code}-${item.id}`,
          slug: `${outlet.code}-${item.id}`,
          name: item.name,
          description: item.description,
          priceMinor: item.priceMinor,
          currency: runtime.market.currency,
          imageUrl: item.imageUrl,
          foodType: item.foodType,
          dietaryTags: item.dietaryTags,
          calories: item.calories,
          offerLabel: item.offerLabel,
        })),
      })),
    })),
    market: {
      currency: runtime.market.currency,
      taxMode: runtime.market.taxMode,
      paymentProvider: runtime.market.paymentProvider,
    },
  };
}

const publicOutletMetadataListSchema = z.array(PublicOutletMetadataDtoSchema);
const publicCategoryListSchema = z.array(PublicCategoryDtoSchema);
const publicMenuItemListSchema = z.array(PublicMenuItemDtoSchema);

async function fetchPublicApiData<T>(options: {
  runtime: PublicApiRuntimeConfig;
  path: string;
  schema: z.ZodType<T>;
}): Promise<T | null> {
  try {
    const apiUrl = new URL(
      `${options.runtime.apiBasePath}${options.path}`,
      options.runtime.publicApiUrl,
    );

    const response = await fetch(apiUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        "x-dk-market": options.runtime.market.market,
      },
    });

    const payload = (await response.json()) as unknown;

    if (!response.ok) {
      const parsedError = apiErrorSchema.safeParse(payload);

      if (!parsedError.success) {
        return null;
      }

      return null;
    }

    const parsed = options.schema.safeParse((payload as { data?: unknown }).data);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function hashString(value: string): number {
  return Array.from(value).reduce(
    (total, char) => total + char.charCodeAt(0),
    0,
  );
}

export async function fetchActiveOutlets(
  runtime: PublicApiRuntimeConfig,
): Promise<Outlet[]> {
  const fromApi =
    (await fetchPublicApiData({
      runtime,
      path: "/metadata/outlets",
      schema: publicOutletMetadataListSchema,
    })) ?? [];

  return fromApi.length > 0
    ? fromApi
    : MOCK_FALLBACK_OUTLETS_BY_MARKET[runtime.market.market];
}

export async function fetchOutletByCode(
  runtime: PublicApiRuntimeConfig,
  code: string,
): Promise<Outlet | null> {
  if (!code.trim()) {
    return null;
  }

  const fromApi = await fetchPublicApiData({
    runtime,
    path: `/metadata/outlets/${encodeURIComponent(code)}`,
    schema: PublicOutletMetadataDtoSchema,
  });

  return fromApi ?? findMockOutlet(runtime.market.market, code);
}

export type FetchOutletHomeOptions = {
  orderTiming?: PublicOrderTiming;
  fulfillmentType?: PublicFulfillmentType;
  date?: string;
};

/** Resolves `/catalog/*` filters from quick mode + optional explicit `orderTiming` + `date` (validated in outlet TZ). */
export function resolvePreorderCatalogOptions(
  input: {
    quick?: string | null;
    orderTiming?: string | null;
    date?: string | null;
  },
  timeZone: string,
  nowMs = Date.now(),
): FetchOutletHomeOptions | undefined {
  const preorder =
    input.quick === "pre-order" || input.orderTiming === "pre_order";
  if (!preorder) return undefined;
  const date = input.date?.trim();
  if (!date) return undefined;
  if (!isValidPreorderDateParam(date, timeZone, nowMs)) return undefined;
  return { orderTiming: "pre_order", date };
}

function buildCatalogSearch(options: FetchOutletHomeOptions = {}) {
  const orderTiming = options.orderTiming ?? "instant";
  const fulfillmentType =
    options.fulfillmentType ??
    (orderTiming === "instant" ? "delivery" : undefined);

  const search = new URLSearchParams({ orderTiming });
  if (fulfillmentType) search.set("fulfillmentType", fulfillmentType);
  if (options.date) search.set("date", options.date);

  return search;
}

function toOutletSummary(
  runtime: PublicRuntimeConfig,
  outlet: Outlet,
) {
  return {
    id: outlet.id,
    code: outlet.code,
    name: outlet.name,
    city: outlet.city ?? outlet.address ?? runtime.market.market,
  };
}

function toMenuItem(item: PublicMenuItemDto): MenuItem {
  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    description: item.description,
    priceMinor: item.priceMinor,
    currency: item.currencyCode,
    imageUrl: item.imageUrl ?? FALLBACK_DISH_IMAGE,
    foodType: mapFoodType(item.foodType),
    dietaryTags: item.dietaryTags,
  };
}

function buildOutletMenu(
  runtime: PublicRuntimeConfig,
  outlet: Outlet,
  kitchens: PublicKitchenDto[],
  categories: PublicCategoryDto[],
  menuItems: PublicMenuItemDto[],
): OutletMenu {
  const itemsByCategory = new Map<string, PublicMenuItemDto[]>();
  for (const item of menuItems) {
    const list = itemsByCategory.get(item.categoryId) ?? [];
    list.push(item);
    itemsByCategory.set(item.categoryId, list);
  }

  const categoriesByKitchen = new Map<string, PublicCategoryDto[]>();
  for (const category of categories) {
    const list = categoriesByKitchen.get(category.kitchenId) ?? [];
    list.push(category);
    categoriesByKitchen.set(category.kitchenId, list);
  }

  const nestedKitchens: Kitchen[] = kitchens
    .map((kitchen) => {
      const cats = (categoriesByKitchen.get(kitchen.id) ?? [])
        .map<MenuCategory>((category) => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
          menuItems: (itemsByCategory.get(category.id) ?? []).map(toMenuItem),
        }))
        .filter((category) => category.menuItems.length > 0);

      return {
        id: kitchen.id,
        name: kitchen.name,
        slug: kitchen.slug,
        categories: cats,
      };
    })
    .filter((kitchen) => kitchen.categories.length > 0);

  return {
    outlet: toOutletSummary(runtime, outlet),
    kitchens: nestedKitchens,
    market: {
      currency: runtime.market.currency,
      taxMode: runtime.market.taxMode,
      paymentProvider: runtime.market.paymentProvider,
    },
  };
}

export async function fetchOutletHome(
  runtime: PublicApiRuntimeConfig,
  outletCode: string,
  options: FetchOutletHomeOptions = {},
): Promise<PublicCatalogHomeDto | null> {
  if (!outletCode.trim()) {
    return null;
  }

  const search = buildCatalogSearch(options);

  const fromApi = await fetchPublicApiData({
    runtime,
    path: `/catalog/outlets/${encodeURIComponent(outletCode)}/home?${search.toString()}`,
    schema: PublicCatalogHomeDtoSchema,
  });

  if (fromApi) {
    return fromApi;
  }

  const mockOutlet = findMockOutlet(runtime.market.market, outletCode);
  if (!mockOutlet) {
    return null;
  }

  return buildMockCatalogHome(mockOutlet, runtime.market);
}

export async function fetchOutletMenu(
  runtime: PublicApiRuntimeConfig,
  outletCode: string,
  options: FetchOutletHomeOptions = {},
): Promise<OutletMenu | null> {
  if (!outletCode.trim()) {
    return null;
  }

  const search = buildCatalogSearch(options);
  const home = await fetchOutletHome(runtime, outletCode, options);

  if (!home) {
    return null;
  }

  const [menuItems, categoriesByKitchen] = await Promise.all([
    fetchPublicApiData({
      runtime,
      path: `/catalog/outlets/${encodeURIComponent(outletCode)}/menu-items?${search.toString()}`,
      schema: publicMenuItemListSchema,
    }),
    Promise.all(
      home.kitchens.map((kitchen) =>
        fetchPublicApiData({
          runtime,
          path: `/catalog/outlets/${encodeURIComponent(outletCode)}/kitchens/${encodeURIComponent(kitchen.id)}/categories?${search.toString()}`,
          schema: publicCategoryListSchema,
        }),
      ),
    ),
  ]);

  if (
    !menuItems ||
    categoriesByKitchen.some((categories) => categories === null)
  ) {
    const mockOutlet = findMockOutlet(runtime.market.market, outletCode);
    if (!mockOutlet) {
      return null;
    }

    return createOutletMenu(runtime, mockOutlet);
  }

  return buildOutletMenu(
    runtime,
    home.outlet,
    home.kitchens,
    categoriesByKitchen.flatMap((categories) => categories ?? []),
    menuItems,
  );
}

export async function fetchOrderDetails(
  runtime: PublicApiRuntimeConfig,
  orderNumber: string,
): Promise<OrderDetails | null> {
  if (!orderNumber.trim()) {
    return null;
  }

  const outlets = await fetchActiveOutlets(runtime);
  const outlet =
    outlets.find((entry) => orderNumber.includes(entry.code.toUpperCase())) ??
    outlets[0];

  if (!outlet) {
    return null;
  }

  const outletMenu = createOutletMenu(runtime, outlet);
  const items = outletMenu.kitchens
    .flatMap((kitchen) =>
      kitchen.categories.flatMap((category) =>
        category.menuItems.slice(0, 1).map((item, index) => ({
          id: `${orderNumber}-${index + 1}`,
          menuItemName: item.name,
          quantity: index + 1,
          unitPriceMinor: item.priceMinor,
          lineTotalMinor: item.priceMinor * (index + 1),
          kitchen: {
            id: kitchen.id,
            name: kitchen.name,
          },
        })),
      ),
    )
    .slice(0, 3);

  const subtotalMinor = items.reduce(
    (total, item) => total + item.lineTotalMinor,
    0,
  );
  const taxMinor = Math.round(
    subtotalMinor * (runtime.market.taxMode === "VAT" ? 0.2 : 0.05),
  );
  const statuses = ["placed", "preparing", "ready", "completed"] as const;
  const status = statuses[hashString(orderNumber) % statuses.length]!;

  return {
    order: {
      id: `order-${orderNumber}`,
      orderNumber,
      status,
      guestName: "Guest",
      currency: runtime.market.currency,
      taxLabel: runtime.market.taxMode,
      paymentProvider: runtime.market.paymentProvider,
      subtotalMinor,
      taxMinor,
      totalMinor: subtotalMinor + taxMinor,
      createdAt: new Date().toISOString(),
    },
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
      city: outlet.city ?? outlet.address ?? runtime.market.market,
    },
    kitchensInvolved: Array.from(
      new Map(items.map((item) => [item.kitchen.id, item.kitchen])).values(),
    ),
    items,
  };
}
