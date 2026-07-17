import type { AppRuntimeConfig } from "@repo/config";
import {
  ClubOfferListDtoSchema,
  PublicCatalogHomeDtoSchema,
  PublicHomepageBootstrapDtoSchema,
  PublicKitchenMenuDtoSchema,
  PublicGuestTrackedOrderListDtoSchema,
  PublicMenuItemDtoSchema,
  PublicOrderDetailDtoSchema,
  PublicOrderTimelineDtoSchema,
  PublicOutletMetadataDtoSchema,
  PublicOutletStatusDtoSchema,
  PublicPreorderHomeDtoSchema,
  PublicPreorderKitchenMenuDtoSchema,
  type PublicCategoryDto,
  type PublicCatalogHomeDto,
  type PublicCustomerOrderStatus,
  type PublicOrderDetailDto,
  type PublicFulfillmentType,
  type PublicHomeBannerDto,
  type PublicHomepageBootstrapDto,
  type PublicGuestTrackedOrderListDto,
  type PublicKitchenDto,
  type PublicMenuItemDto,
  type PublicOrderTimelineEventDto,
  type PublicOrderTiming,
  type PublicOutletMetadataDto,
  type PublicOutletStatusDto,
  type PublicPreOrderSlotDto,
  type ClubOfferListDto,
} from "@repo/shared";
import { z } from "zod";

import {
  earliestPreorderCalendarDay,
  isValidPreorderDateParam,
} from "@/lib/pre-order-schedule";
import { parsePublicQuickMode } from "@/lib/public-quick-mode";

const FALLBACK_DISH_IMAGE = "/images/signature-bowl.jpg";

function mapFoodType(value: PublicMenuItemDto["foodType"]): MenuItemFoodType {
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
  /** false = temporarily out of stock: shown greyed-out and non-orderable. */
  isAvailable: boolean;
  /** Public dish photo (catalog / CDN). */
  imageUrl: string;
  foodType?: MenuItemFoodType;
  dietaryTags?: string[];
  calories?: number;
  offerLabel?: string;
  preOrderSlots?: PublicMenuItemDto["preOrderSlots"];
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
    fulfillmentType: PublicFulfillmentType;
    guestName: string;
    currency: string;
    taxLabel: "VAT" | "GST";
    paymentProvider: "stripe" | "razorpay";
    subtotalMinor: number;
    deliveryFeeMinor: number;
    taxMinor: number;
    feeMinor: number;
    discountMinor: number;
    donationMinor: number;
    totalMinor: number;
    paidMinor: number;
    balanceDueMinor: number;
    paymentMethod: "cod" | "pay_at_pickup" | "online" | null;
    paymentStatus: "pending" | null;
    paymentInstrument: string | null;
    giftCardMinor: number;
    prepEtaMinutes: number | null;
    deliveryEtaMinutes: number | null;
    createdAt: string;
    cancellationReason: string | null;
    preOrder: PublicOrderDetailDto["preOrder"];
  };
  refunds: PublicOrderDetailDto["refunds"];
  adjustments: Array<{
    kind: "tax" | "fee" | "donation" | "discount";
    code: string;
    name: string;
    amountMinor: number;
    rateBps?: number | null;
    taxableAmountMinor?: number | null;
  }>;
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
    brandId: string;
    brandName: string;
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
  PublicPreOrderSlotDto,
  PublicHomeBannerDto,
};

const publicOutletMetadataListSchema = z.array(PublicOutletMetadataDtoSchema);
const publicMenuItemListSchema = z.array(PublicMenuItemDtoSchema);

const PUBLIC_CACHE_REVALIDATE_SECONDS = {
  outletMetadata: 10 * 60,
  catalogHome: 5 * 60,
  menu: 60,
} as const;

type PublicApiCachePolicy =
  | { mode: "revalidate"; seconds: number }
  | { mode: "no-store" };

/**
 * Transient network/server failures on these idempotent GETs must not surface
 * to the user as a full-page error. We retry a couple of times with a short
 * backoff before giving up; deterministic failures (4xx, schema mismatch) are
 * not retried. Every failure is logged so we're not blind to the cause.
 */
const PUBLIC_API_MAX_ATTEMPTS = 3;
const PUBLIC_API_RETRY_BASE_DELAY_MS = 150;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchPublicApiData<T>(options: {
  runtime: PublicApiRuntimeConfig;
  path: string;
  schema: z.ZodType<T>;
  headers?: Record<string, string>;
  cache?: PublicApiCachePolicy;
  tags?: string[];
}): Promise<T | null> {
  const apiUrl = new URL(
    `${options.runtime.apiBasePath}${options.path}`,
    options.runtime.publicApiUrl,
  );
  const cachePolicy = options.cache ?? { mode: "no-store" };
  const cacheOptions =
    cachePolicy.mode === "revalidate"
      ? { next: { revalidate: cachePolicy.seconds, tags: options.tags } }
      : { cache: "no-store" as const };

  for (let attempt = 1; attempt <= PUBLIC_API_MAX_ATTEMPTS; attempt += 1) {
    const isLastAttempt = attempt === PUBLIC_API_MAX_ATTEMPTS;
    try {
      const response = await fetch(apiUrl, {
        method: "GET",
        ...cacheOptions,
        headers: {
          "x-dk-market": options.runtime.market.market,
          ...options.headers,
        },
      });

      const payload = (await response.json()) as unknown;

      if (!response.ok) {
        // 5xx is likely transient (API restart, upstream blip) → retry.
        // 4xx is deterministic → give up immediately.
        if (response.status >= 500 && !isLastAttempt) {
          console.warn("public api request failed, retrying", {
            path: options.path,
            status: response.status,
            attempt,
          });
          await sleep(PUBLIC_API_RETRY_BASE_DELAY_MS * attempt);
          continue;
        }
        console.error("public api request failed", {
          path: options.path,
          status: response.status,
          attempt,
        });
        return null;
      }

      const parsed = options.schema.safeParse(
        (payload as { data?: unknown }).data,
      );
      if (!parsed.success) {
        console.error("public api response failed schema validation", {
          path: options.path,
          issues: parsed.error.issues,
        });
        return null;
      }
      return parsed.data;
    } catch (error) {
      // Network error / connection reset / timeout → retry when possible.
      if (!isLastAttempt) {
        console.warn("public api request errored, retrying", {
          path: options.path,
          attempt,
          error: error instanceof Error ? error.message : String(error),
        });
        await sleep(PUBLIC_API_RETRY_BASE_DELAY_MS * attempt);
        continue;
      }
      console.error("public api request errored", {
        path: options.path,
        attempt,
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }

  return null;
}

export async function fetchActiveOutlets(
  runtime: PublicApiRuntimeConfig,
): Promise<Outlet[]> {
  return (
    (await fetchPublicApiData({
      runtime,
      path: "/metadata/outlets",
      schema: publicOutletMetadataListSchema,
      cache: {
        mode: "revalidate",
        seconds: PUBLIC_CACHE_REVALIDATE_SECONDS.outletMetadata,
      },
    })) ?? []
  );
}

export async function fetchOutletByCode(
  runtime: PublicApiRuntimeConfig,
  code: string,
): Promise<Outlet | null> {
  if (!code.trim()) {
    return null;
  }

  return fetchPublicApiData({
    runtime,
    path: `/metadata/outlets/${encodeURIComponent(code)}`,
    schema: PublicOutletMetadataDtoSchema,
    cache: {
      mode: "revalidate",
      seconds: PUBLIC_CACHE_REVALIDATE_SECONDS.outletMetadata,
    },
  });
}

export async function fetchOutletStatus(
  runtime: PublicApiRuntimeConfig,
  code: string,
): Promise<PublicOutletStatusDto | null> {
  if (!code.trim()) return null;

  return fetchPublicApiData({
    runtime,
    path: `/metadata/outlets/${encodeURIComponent(code)}/status`,
    schema: PublicOutletStatusDtoSchema,
    cache: { mode: "no-store" },
  });
}

export async function fetchGuestTrackedOrders(
  runtime: PublicApiRuntimeConfig,
  cookie: string | null,
): Promise<PublicGuestTrackedOrderListDto | null> {
  return fetchPublicApiData({
    runtime,
    path: "/orders/tracked",
    schema: PublicGuestTrackedOrderListDtoSchema,
    headers: cookie ? { cookie } : undefined,
    cache: { mode: "no-store" },
  });
}

export async function fetchClubOffers(
  runtime: PublicApiRuntimeConfig,
  cookie: string | null,
): Promise<ClubOfferListDto | null> {
  return fetchPublicApiData({
    runtime,
    path: "/club/offers",
    schema: ClubOfferListDtoSchema,
    headers: cookie ? { cookie } : undefined,
    cache: { mode: "no-store" },
  });
}

export type FetchOutletHomeOptions = {
  orderTiming?: PublicOrderTiming;
  fulfillmentType?: PublicFulfillmentType;
  date?: string;
  slot?: string;
  preOrderMode?: "advance" | "pay_later";
};

export type FetchHomepageBootstrapOptions = FetchOutletHomeOptions & {
  outletCode?: string | null;
};

/** Resolves `/catalog/*` filters from quick mode + optional explicit `orderTiming` + `date` (validated in outlet TZ). */
export function resolvePublicCatalogOptions(
  input: {
    mode?: string | null;
    quick?: string | null;
    orderTiming?: string | null;
    date?: string | null;
    preOrderMode?: string | null;
  },
  timeZone: string,
  nowMs = Date.now(),
): FetchOutletHomeOptions {
  const quickMode = parsePublicQuickMode(
    input.mode ??
      input.quick ??
      (input.orderTiming === "pre_order" ? "preorder" : null),
  );

  if (quickMode === "take-away") {
    return { orderTiming: "instant", fulfillmentType: "pickup" };
  }

  if (quickMode !== "pre-order") {
    return { orderTiming: "instant", fulfillmentType: "delivery" };
  }

  const date = input.date?.trim();
  const preOrderMode =
    input.preOrderMode === "pay_later" ? "pay_later" : "advance";
  if (date && isValidPreorderDateParam(date, timeZone, nowMs)) {
    return { orderTiming: "pre_order", date, preOrderMode };
  }
  return {
    orderTiming: "pre_order",
    date: earliestPreorderCalendarDay(timeZone, nowMs),
    preOrderMode,
  };
}

export function resolvePreorderCatalogOptions(
  input: {
    mode?: string | null;
    quick?: string | null;
    orderTiming?: string | null;
    date?: string | null;
    preOrderMode?: string | null;
  },
  timeZone: string,
  nowMs = Date.now(),
): FetchOutletHomeOptions | undefined {
  const options = resolvePublicCatalogOptions(input, timeZone, nowMs);
  return options.orderTiming === "pre_order" ? options : undefined;
}

function buildCatalogSearch(options: FetchOutletHomeOptions = {}) {
  const orderTiming = options.orderTiming ?? "instant";
  const fulfillmentType =
    options.fulfillmentType ??
    (orderTiming === "instant" ? "delivery" : undefined);

  const search = new URLSearchParams();
  if (orderTiming === "instant" && fulfillmentType === "delivery") {
    search.set("mode", "delivery");
  } else if (orderTiming === "instant" && fulfillmentType === "pickup") {
    search.set("mode", "takeaway");
  } else {
    search.set("orderTiming", orderTiming);
    if (fulfillmentType) search.set("fulfillmentType", fulfillmentType);
  }
  if (options.date) search.set("date", options.date);

  return search;
}

function buildPreorderSearch(options: FetchOutletHomeOptions = {}) {
  const search = new URLSearchParams();
  if (options.date) search.set("date", options.date);
  if (options.slot) search.set("slot", options.slot);
  if (options.preOrderMode) search.set("preOrderMode", options.preOrderMode);
  return search;
}

function publicCatalogTags(outletCode: string) {
  return ["public-catalog", `public-catalog:${outletCode}`];
}

function publicPreorderTags(outletCode: string) {
  return ["public-preorder", `public-preorder:${outletCode}`];
}

function toOutletSummary(runtime: PublicRuntimeConfig, outlet: Outlet) {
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
    isAvailable: item.isAvailable,
    imageUrl: item.imageUrl ?? FALLBACK_DISH_IMAGE,
    foodType: mapFoodType(item.foodType),
    dietaryTags: item.dietaryTags,
    preOrderSlots: item.preOrderSlots,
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

  return fetchPublicApiData({
    runtime,
    path: `/catalog/outlets/${encodeURIComponent(outletCode)}/home?${search.toString()}`,
    schema: PublicCatalogHomeDtoSchema,
    tags: publicCatalogTags(outletCode),
    cache: {
      mode: "revalidate",
      seconds: PUBLIC_CACHE_REVALIDATE_SECONDS.catalogHome,
    },
  });
}

export async function fetchPreorderHome(
  runtime: PublicApiRuntimeConfig,
  outletCode: string,
  options: FetchOutletHomeOptions = {},
) {
  if (!outletCode.trim()) return null;
  const search = buildPreorderSearch(options);
  const qs = search.toString();

  return fetchPublicApiData({
    runtime,
    path: `/preorder/outlets/${encodeURIComponent(outletCode)}/home${qs ? `?${qs}` : ""}`,
    schema: PublicPreorderHomeDtoSchema,
    tags: publicPreorderTags(outletCode),
    cache: {
      mode: "revalidate",
      seconds: PUBLIC_CACHE_REVALIDATE_SECONDS.catalogHome,
    },
  });
}

export async function fetchHomepageBootstrap(
  runtime: PublicApiRuntimeConfig,
  options: FetchHomepageBootstrapOptions = {},
): Promise<PublicHomepageBootstrapDto | null> {
  const search = buildCatalogSearch(options);
  if (options.outletCode?.trim()) {
    search.set("outletCode", options.outletCode);
  }

  return fetchPublicApiData({
    runtime,
    path: `/catalog/home/bootstrap?${search.toString()}`,
    schema: PublicHomepageBootstrapDtoSchema,
    tags: options.outletCode
      ? publicCatalogTags(options.outletCode)
      : ["public-catalog"],
    cache: {
      mode: "revalidate",
      seconds: PUBLIC_CACHE_REVALIDATE_SECONDS.catalogHome,
    },
  });
}

export async function fetchKitchenMenu(
  runtime: PublicApiRuntimeConfig,
  outletCode: string,
  kitchenSlug: string,
  options: FetchOutletHomeOptions = {},
): Promise<OutletMenu | null> {
  if (!outletCode.trim() || !kitchenSlug.trim()) {
    return null;
  }

  const search = buildCatalogSearch(options);
  const isPreorder = options.orderTiming === "pre_order";
  const preorderSearch = buildPreorderSearch(options);
  const kitchenMenu = await fetchPublicApiData({
    runtime,
    path: isPreorder
      ? `/preorder/outlets/${encodeURIComponent(outletCode)}/kitchens/${encodeURIComponent(kitchenSlug)}/menu?${preorderSearch.toString()}`
      : `/catalog/outlets/${encodeURIComponent(outletCode)}/kitchens/${encodeURIComponent(kitchenSlug)}/menu?${search.toString()}`,
    schema: isPreorder
      ? PublicPreorderKitchenMenuDtoSchema
      : PublicKitchenMenuDtoSchema,
    tags: isPreorder
      ? publicPreorderTags(outletCode)
      : publicCatalogTags(outletCode),
    cache: {
      mode: "revalidate",
      seconds: PUBLIC_CACHE_REVALIDATE_SECONDS.menu,
    },
  });

  if (!kitchenMenu) return null;

  return buildOutletMenu(
    runtime,
    kitchenMenu.outlet,
    [kitchenMenu.kitchen],
    kitchenMenu.categories,
    kitchenMenu.menuItems,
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
    search.set("q", params.search);
  }
  const isPreorder = params.orderTiming === "pre_order";
  const preorderSearch = buildPreorderSearch(params);
  if (params.search) preorderSearch.set("q", params.search);

  return fetchPublicApiData({
    runtime,
    path: isPreorder
      ? `/preorder/outlets/${encodeURIComponent(outletCode)}/search?${preorderSearch.toString()}`
      : `/catalog/outlets/${encodeURIComponent(outletCode)}/search?${search.toString()}`,
    schema: publicMenuItemListSchema,
    tags: isPreorder
      ? publicPreorderTags(outletCode)
      : publicCatalogTags(outletCode),
    cache: {
      mode: "revalidate",
      seconds: PUBLIC_CACHE_REVALIDATE_SECONDS.menu,
    },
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
      cache: { mode: "no-store" },
    }),
    fetchPublicApiData({
      runtime,
      path: `/orders/${encodeURIComponent(orderNumber)}/events`,
      schema: PublicOrderTimelineDtoSchema,
      headers: forwardedHeaders,
      cache: { mode: "no-store" },
    }),
  ]);

  if (!order) return null;

  const items = order.items.map((item) => ({
    id: item.id,
    menuItemName: item.itemName,
    brandId: item.brandId,
    brandName: item.brandName,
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
      fulfillmentType: order.fulfillmentType,
      guestName: order.customer.name,
      currency: order.currencyCode,
      taxLabel: runtime.market.taxMode,
      paymentProvider: runtime.market.paymentProvider,
      subtotalMinor: order.totals.subtotalMinor,
      deliveryFeeMinor: order.totals.deliveryFeeMinor,
      taxMinor: order.totals.taxMinor,
      feeMinor: order.totals.feeMinor,
      discountMinor: order.totals.discountMinor,
      donationMinor: order.totals.donationMinor,
      totalMinor: order.totals.totalMinor,
      paidMinor: order.totals.paidMinor,
      balanceDueMinor: order.totals.balanceDueMinor,
      paymentMethod: order.payment?.method ?? null,
      paymentStatus: order.payment?.status ?? null,
      paymentInstrument: order.payment?.instrument ?? null,
      giftCardMinor: order.payment?.giftCardMinor ?? order.totals.giftCardMinor,
      prepEtaMinutes: order.prepEtaMinutes,
      deliveryEtaMinutes: order.deliveryEtaMinutes,
      createdAt: order.placedAt,
      cancellationReason: order.cancellationReason,
      preOrder: order.preOrder,
    },
    refunds: order.refunds,
    adjustments: order.adjustments,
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
