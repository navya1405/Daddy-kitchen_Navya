import type { AppRuntimeConfig } from "@repo/config";
import {
  apiErrorSchema,
  PublicCategoryDtoSchema,
  PublicCatalogHomeDtoSchema,
  PublicMenuItemDtoSchema,
  PublicOrderDetailDtoSchema,
  PublicOrderTimelineDtoSchema,
  PublicOutletMetadataDtoSchema,
  type PublicCategoryDto,
  type PublicCatalogHomeDto,
  type PublicCustomerOrderStatus,
  type PublicFulfillmentType,
  type PublicKitchenDto,
  type PublicMenuItemDto,
  type PublicOrderTimelineEventDto,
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
  brandLogoUrl: string | null;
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
    status: PublicCustomerOrderStatus;
    guestName: string;
    currency: string;
    taxLabel: "VAT" | "GST";
    paymentProvider: "stripe" | "razorpay";
    subtotalMinor: number;
    deliveryFeeMinor: number;
    taxMinor: number;
    discountMinor: number;
    totalMinor: number;
    paidMinor: number;
    balanceDueMinor: number;
    paymentMethod: "cod" | "pay_at_pickup" | null;
    paymentStatus: "pending" | null;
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
  events: PublicOrderTimelineEventDto[];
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
      brandLogoUrl: null,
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
  headers?: Record<string, string>;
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
        ...options.headers,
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
        brandLogoUrl: kitchen.brandLogoUrl,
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

export async function fetchOutletMenuItems(
  runtime: PublicApiRuntimeConfig,
  outletCode: string,
  params: { search?: string } & FetchOutletHomeOptions = {},
): Promise<PublicMenuItemDto[] | null> {
  if (!outletCode.trim()) {
    return null;
  }

  const search = buildCatalogSearch(params);
  if (params.search) {
    search.set("search", params.search);
  }

  return fetchPublicApiData({
    runtime,
    path: `/catalog/outlets/${encodeURIComponent(outletCode)}/menu-items?${search.toString()}`,
    schema: publicMenuItemListSchema,
  });
}

export async function fetchOrderDetails(
  runtime: PublicApiRuntimeConfig,
  orderNumber: string,
  cookieHeader?: string | null,
): Promise<OrderDetails | null> {
  if (!orderNumber.trim()) {
    return null;
  }

  const forwardedHeaders = cookieHeader ? { cookie: cookieHeader } : undefined;
  const [order, timeline] = await Promise.all([
    fetchPublicApiData({
      runtime,
      path: `/orders/${encodeURIComponent(orderNumber)}`,
      schema: PublicOrderDetailDtoSchema,
      headers: forwardedHeaders,
    }),
    fetchPublicApiData({
      runtime,
      path: `/orders/${encodeURIComponent(orderNumber)}/events`,
      schema: PublicOrderTimelineDtoSchema,
      headers: forwardedHeaders,
    }),
  ]);

  if (!order) return null;

  const items = order.items.map((item) => ({
    id: item.id,
    menuItemName: item.itemName,
    quantity: item.quantity,
    unitPriceMinor: item.unitPriceMinor,
    lineTotalMinor: item.lineTotalMinor,
    kitchen: item.kitchen ?? {
      id: item.id,
      name: item.categoryName ?? item.brandName,
    },
  }));

  return {
    order: {
      id: order.publicId,
      orderNumber: order.publicId,
      status: order.status,
      guestName: order.customer.name,
      currency: order.currencyCode,
      taxLabel: runtime.market.taxMode,
      paymentProvider: runtime.market.paymentProvider,
      subtotalMinor: order.totals.subtotalMinor,
      deliveryFeeMinor: order.totals.deliveryFeeMinor,
      taxMinor: order.totals.taxMinor,
      discountMinor: order.totals.discountMinor,
      totalMinor: order.totals.totalMinor,
      paidMinor: order.totals.paidMinor,
      balanceDueMinor: order.totals.balanceDueMinor,
      paymentMethod: order.payment?.method ?? null,
      paymentStatus: order.payment?.status ?? null,
      createdAt: order.placedAt,
    },
    outlet: {
      id: order.outlet.id,
      code: order.outlet.code,
      name: order.outlet.name,
      city: order.outlet.city ?? runtime.market.market,
    },
    kitchensInvolved: Array.from(
      new Map(items.map((item) => [item.kitchen.id, item.kitchen])).values(),
    ),
    items,
    events: timeline?.events ?? [],
  };
}
