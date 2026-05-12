import { Prisma, prisma, type Market } from "@repo/db";
import type {
  PublicCartValidateRequest,
  PublicCartValidationDto,
  PublicCartValidatedLineDto,
  PublicCatalogHomeDto,
  PublicCatalogHomeQuery,
  PublicCategoryDto,
  PublicFulfillmentType,
  PublicKitchenDto,
  PublicListCategoriesQuery,
  PublicListKitchensQuery,
  PublicListMenuItemsQuery,
  PublicListPreOrderSlotsQuery,
  PublicMenuItemDto,
  PublicMenuItemParams,
  PublicMenuItemSort,
  PublicOutletMetadataDto,
  PublicPreOrderSlotDto,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import { toPublicOutletMetadataDto } from "@/modules/metadata/metadata.schemas";

const publicKitchenStatuses = ["open", "pre_order_only"] as const;

type PublicCatalogModeQuery = {
  orderTiming: PublicListMenuItemsQuery["orderTiming"];
  fulfillmentType?: PublicFulfillmentType;
  date?: string;
};

type PublicKitchenRow = Prisma.KitchenGetPayload<{ include: { brand: true } }>;
type PublicCategoryRow = Prisma.CategoryGetPayload<Prisma.CategoryDefaultArgs>;
type PublicMenuItemRow = Prisma.MenuItemGetPayload<{
  include: {
    category: true;
    preOrderSlotItems: { include: { slot: true } };
  };
}>;
type PublicPreOrderSlotRow = Prisma.PreOrderSlotGetPayload<{
  include: { items: { select: { id: true } } };
}>;
type PublicCartMenuItemRow = Prisma.MenuItemGetPayload<{
  include: { category: true };
}>;
type DecimalLike = { toNumber(): number };
type PublicOutletMetadataRow = {
  id: string;
  code: string;
  name: string;
  market: PublicOutletMetadataDto["market"];
  city: string | null;
  address: string | null;
  postalCode: string | null;
  timezone: string | null;
  latitude: DecimalLike | null;
  longitude: DecimalLike | null;
  defaultDeliveryRadiusKm: DecimalLike | null;
  operatingHours: unknown | null;
  deliveryZones: Array<{
    id: string;
    type: PublicOutletMetadataDto["deliveryZones"][number]["type"];
    code: string;
    name: string;
    radiusKm: DecimalLike | null;
    polygon: unknown | null;
    feeMinor: number;
    minimumOrderMinor: number;
    estimatedMinutes: number | null;
    sortOrder: number;
    isDefault: boolean;
  }>;
};

const publicOutletMetadataArgs = {
  select: {
    id: true,
    code: true,
    name: true,
    market: true,
    city: true,
    address: true,
    postalCode: true,
    timezone: true,
    latitude: true,
    longitude: true,
    defaultDeliveryRadiusKm: true,
    operatingHours: true,
    deliveryZones: {
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        type: true,
        code: true,
        name: true,
        radiusKm: true,
        polygon: true,
        feeMinor: true,
        minimumOrderMinor: true,
        estimatedMinutes: true,
        sortOrder: true,
        isDefault: true,
      },
    },
  },
} satisfies Prisma.OutletDefaultArgs;

type PublicOutletMetadataRecord = Prisma.OutletGetPayload<
  typeof publicOutletMetadataArgs
>;

function parseCatalogDate(date: string | undefined): Date | undefined {
  return date ? new Date(`${date}T00:00:00.000Z`) : undefined;
}

function toIsoDate(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function toIsoDateTime(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function marketCurrencyCode(market: Market): string {
  return market === "IN" ? "INR" : "GBP";
}

function publicBaseKitchenWhere(
  market: Market,
  outletId: string,
  kitchenId?: string,
): Prisma.KitchenWhereInput {
  return {
    id: kitchenId,
    outletId,
    isActive: true,
    status: { in: [...publicKitchenStatuses] },
    outlet: {
      market,
      isActive: true,
    },
  };
}

function publicKitchenWhere(
  market: Market,
  outletId: string,
  query: PublicCatalogModeQuery,
  kitchenId?: string,
): Prisma.KitchenWhereInput {
  const base = publicBaseKitchenWhere(market, outletId, kitchenId);

  if (query.orderTiming === "instant") {
    return {
      ...base,
      status: "open",
      acceptsInstant: true,
      isAcceptingOrders: true,
    };
  }

  return {
    ...base,
    acceptsPreOrders: true,
  };
}

function fulfillmentAvailabilityWhere(
  fulfillmentType: PublicFulfillmentType | undefined,
): Prisma.MenuItemWhereInput {
  switch (fulfillmentType) {
    case "delivery":
      return { isDeliveryAvailable: true };
    case "pickup":
      return { isPickupAvailable: true };
    case "walk_in":
      return { isWalkInAvailable: true };
    default:
      return {};
  }
}

function activePreOrderSlotItemWhere(filters: {
  outletId: string;
  date?: string;
}): Prisma.PreOrderSlotItemWhereInput {
  return {
    isActive: true,
    slot: {
      outletId: filters.outletId,
      isActive: true,
      fulfillmentDate: parseCatalogDate(filters.date),
    },
  };
}

function publicMenuItemWhere(filters: {
  outletId: string;
  market: Market;
  query: PublicCatalogModeQuery;
  kitchenId?: string;
  categoryId?: string;
  foodType?: PublicListMenuItemsQuery["foodType"];
  dietaryTag?: string;
  search?: string;
}): Prisma.MenuItemWhereInput {
  const andFilters: Prisma.MenuItemWhereInput[] = [];
  const date = parseCatalogDate(filters.query.date);

  if (filters.search && filters.search.length > 0) {
    andFilters.push({
      OR: [
        {
          name: {
            contains: filters.search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
        {
          description: {
            contains: filters.search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
      ],
    });
  }

  if (filters.query.orderTiming === "instant") {
    andFilters.push({ isPreOrderOnly: false });
  } else {
    andFilters.push({
      OR: [
        { isPreOrderOnly: true },
        { preOrderMode: { not: null } },
        {
          preOrderSlotItems: {
            some: activePreOrderSlotItemWhere({
              outletId: filters.outletId,
              date: filters.query.date,
            }),
          },
        },
      ],
    });

    if (date) {
      andFilters.push(
        {
          OR: [
            { availableFromDate: null },
            { availableFromDate: { lte: date } },
          ],
        },
        {
          OR: [{ availableToDate: null }, { availableToDate: { gte: date } }],
        },
        {
          preOrderSlotItems: {
            some: activePreOrderSlotItemWhere({
              outletId: filters.outletId,
              date: filters.query.date,
            }),
          },
        },
      );
    }
  }

  return {
    kitchen: publicKitchenWhere(
      filters.market,
      filters.outletId,
      filters.query,
      filters.kitchenId,
    ),
    category: { isActive: true },
    isActive: true,
    isAvailable: true,
    kitchenId: filters.kitchenId,
    categoryId: filters.categoryId,
    foodType: filters.foodType,
    dietaryTags: filters.dietaryTag ? { has: filters.dietaryTag } : undefined,
    ...fulfillmentAvailabilityWhere(filters.query.fulfillmentType),
    ...(andFilters.length > 0 ? { AND: andFilters } : {}),
  };
}

function publicMenuItemsOrderBy(
  sort: PublicMenuItemSort | undefined,
): Prisma.MenuItemOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return [{ priceMinor: "asc" }, { sortOrder: "asc" }, { name: "asc" }];
    case "price_desc":
      return [{ priceMinor: "desc" }, { sortOrder: "asc" }, { name: "asc" }];
    case "name_asc":
      return [{ name: "asc" }];
    case "name_desc":
      return [{ name: "desc" }];
    default:
      return [{ sortOrder: "asc" }, { name: "asc" }];
  }
}

async function requirePublicOutlet(market: Market, outletCode: string) {
  const outlet = await prisma.outlet.findFirst({
    where: {
      code: outletCode,
      market,
      isActive: true,
    },
    select: { id: true },
  });

  if (!outlet) {
    throw new NotFoundError("Outlet not found.");
  }

  return outlet;
}

async function requirePublicOutletMetadata(
  market: Market,
  outletCode: string,
): Promise<PublicOutletMetadataDto> {
  const outlet = await prisma.outlet.findFirst({
    where: {
      code: outletCode,
      market,
      isActive: true,
    },
    ...publicOutletMetadataArgs,
  });

  if (!outlet) {
    throw new NotFoundError("Outlet not found.");
  }

  return toPublicOutletMetadataDto(outlet as PublicOutletMetadataRecord);
}

async function requirePublicKitchen(
  market: Market,
  outletId: string,
  kitchenId: string,
  query: PublicCatalogModeQuery,
) {
  const kitchen = await prisma.kitchen.findFirst({
    where: publicKitchenWhere(market, outletId, query, kitchenId),
    select: { id: true },
  });

  if (!kitchen) {
    throw new NotFoundError("Kitchen not found for this outlet.");
  }

  return kitchen;
}

async function toPublicKitchenDto(
  market: Market,
  query: PublicListKitchensQuery,
  kitchen: PublicKitchenRow,
): Promise<PublicKitchenDto> {
  const [menuItemCount, categoryCount] = await Promise.all([
    prisma.menuItem.count({
      where: publicMenuItemWhere({
        market,
        query,
        outletId: kitchen.outletId,
        kitchenId: kitchen.id,
      }),
    }),
    prisma.category.count({
      where: {
        kitchenId: kitchen.id,
        isActive: true,
        menuItems: {
          some: publicMenuItemWhere({
            market,
            query,
            outletId: kitchen.outletId,
            kitchenId: kitchen.id,
          }),
        },
      },
    }),
  ]);

  return {
    id: kitchen.id,
    outletId: kitchen.outletId,
    brandId: kitchen.brandId,
    brandCode: kitchen.brand.code,
    brandName: kitchen.brand.name,
    brandLogoUrl: kitchen.brand.logoUrl,
    name: kitchen.name,
    slug: kitchen.slug,
    status: kitchen.status,
    sortOrder: kitchen.sortOrder,
    acceptsPreOrders: kitchen.acceptsPreOrders,
    menuItemCount,
    categoryCount,
  };
}

async function toPublicCategoryDto(
  market: Market,
  outletId: string,
  query: PublicListCategoriesQuery,
  category: PublicCategoryRow,
): Promise<PublicCategoryDto> {
  const menuItemCount = await prisma.menuItem.count({
    where: publicMenuItemWhere({
      market,
      query,
      outletId,
      kitchenId: category.kitchenId,
      categoryId: category.id,
    }),
  });

  return {
    id: category.id,
    kitchenId: category.kitchenId,
    brandId: category.brandId,
    name: category.name,
    slug: category.slug,
    description: category.description,
    sortOrder: category.sortOrder,
    menuItemCount,
  };
}

function toPublicMenuItemDto(
  menuItem: PublicMenuItemRow,
  options: { includePreOrderSlots?: boolean } = {},
): PublicMenuItemDto {
  return {
    id: menuItem.id,
    kitchenId: menuItem.kitchenId,
    brandId: menuItem.brandId,
    categoryId: menuItem.categoryId,
    categoryName: menuItem.category.name,
    name: menuItem.name,
    slug: menuItem.slug,
    description: menuItem.description,
    imageUrl: menuItem.imageUrl,
    priceMinor: menuItem.priceMinor,
    currencyCode: menuItem.currencyCode,
    foodType: menuItem.foodType,
    allergens: menuItem.allergens,
    dietaryTags: menuItem.dietaryTags,
    isDeliveryAvailable: menuItem.isDeliveryAvailable,
    isPickupAvailable: menuItem.isPickupAvailable,
    isWalkInAvailable: menuItem.isWalkInAvailable,
    isPreOrderOnly: menuItem.isPreOrderOnly,
    preOrderMode: menuItem.preOrderMode,
    availableFromDate: toIsoDate(menuItem.availableFromDate),
    availableToDate: toIsoDate(menuItem.availableToDate),
    sortOrder: menuItem.sortOrder,
    ...(options.includePreOrderSlots
      ? {
          preOrderSlots: menuItem.preOrderSlotItems.map((slotItem) => ({
            id: slotItem.id,
            slotId: slotItem.slotId,
            code: slotItem.slot.code,
            name: slotItem.slot.name,
            fulfillmentDate: toIsoDate(slotItem.slot.fulfillmentDate) ?? "",
            mode: slotItem.mode,
            depositType: slotItem.depositType,
            depositValueMinor: slotItem.depositValueMinor,
            depositBasisPoints: slotItem.depositBasisPoints,
            orderCutoffAt: toIsoDateTime(slotItem.slot.orderCutoffAt),
            amendmentCutoffAt: toIsoDateTime(slotItem.slot.amendmentCutoffAt),
          })),
        }
      : {}),
  };
}

function toPublicPreOrderSlotDto(
  slot: PublicPreOrderSlotRow,
): PublicPreOrderSlotDto {
  return {
    id: slot.id,
    outletId: slot.outletId,
    kitchenId: slot.kitchenId,
    code: slot.code,
    name: slot.name,
    fulfillmentDate: toIsoDate(slot.fulfillmentDate) ?? "",
    orderCutoffAt: toIsoDateTime(slot.orderCutoffAt),
    amendmentCutoffAt: toIsoDateTime(slot.amendmentCutoffAt),
    cancellationWindowHours: slot.cancellationWindowHours,
    advanceCapacity: slot.advanceCapacity,
    payLaterCapacity: slot.payLaterCapacity,
    itemCount: slot.items.length,
  };
}

function normalizeCartItems(items: PublicCartValidateRequest["items"]) {
  const normalized = new Map<string, PublicCartValidateRequest["items"][number]>();

  for (const item of items) {
    const existing = normalized.get(item.menuItemId);
    if (existing) {
      normalized.set(item.menuItemId, {
        ...existing,
        quantity: existing.quantity + item.quantity,
        note: item.note ?? existing.note ?? null,
      });
      continue;
    }

    normalized.set(item.menuItemId, item);
  }

  return Array.from(normalized.values());
}

function minimumOrderMinorForFulfillment(
  outlet: PublicOutletMetadataDto,
  fulfillmentType: PublicFulfillmentType | undefined,
): number {
  if (fulfillmentType !== "delivery") {
    return 0;
  }

  return (
    outlet.deliveryZones.find((zone) => zone.isDefault)?.minimumOrderMinor ?? 0
  );
}

function toPublicCartValidatedLineDto(
  menuItem: PublicCartMenuItemRow,
  quantity: number,
): PublicCartValidatedLineDto {
  return {
    menuItemId: menuItem.id,
    kitchenId: menuItem.kitchenId,
    name: menuItem.name,
    quantity,
    unitPriceMinor: menuItem.priceMinor,
    lineTotalMinor: menuItem.priceMinor * quantity,
    currencyCode: menuItem.currencyCode,
    available: true,
    issues: [],
  };
}

async function requirePublicMenuItem(
  market: Market,
  outletId: string,
  params: PublicMenuItemParams,
): Promise<PublicMenuItemRow> {
  const menuItem = await prisma.menuItem.findFirst({
    where: {
      slug: params.slug,
      kitchenId: params.kitchenId,
      kitchen: publicBaseKitchenWhere(market, outletId, params.kitchenId),
      category: { isActive: true },
      isActive: true,
      isAvailable: true,
    },
    include: {
      category: true,
      preOrderSlotItems: {
        where: activePreOrderSlotItemWhere({ outletId }),
        include: { slot: true },
        orderBy: [{ createdAt: "asc" }],
      },
    },
  });

  if (!menuItem) {
    throw new NotFoundError("Menu item not found for this kitchen.");
  }

  return menuItem;
}

export async function listPublicKitchens(
  market: Market,
  outletCode: string,
  query: PublicListKitchensQuery,
): Promise<PublicKitchenDto[]> {
  const outlet = await requirePublicOutlet(market, outletCode);

  const kitchens = await prisma.kitchen.findMany({
    where: publicKitchenWhere(market, outlet.id, query),
    include: { brand: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return Promise.all(
    kitchens.map((kitchen) => toPublicKitchenDto(market, query, kitchen)),
  );
}

export async function listPublicCategories(
  market: Market,
  outletCode: string,
  kitchenId: string,
  query: PublicListCategoriesQuery,
): Promise<PublicCategoryDto[]> {
  const outlet = await requirePublicOutlet(market, outletCode);
  const outletId = outlet.id;

  await requirePublicKitchen(market, outletId, kitchenId, query);

  const categories = await prisma.category.findMany({
    where: {
      kitchenId,
      isActive: true,
      menuItems: {
        some: publicMenuItemWhere({ market, outletId, query, kitchenId }),
      },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return Promise.all(
    categories.map((category) =>
      toPublicCategoryDto(market, outletId, query, category),
    ),
  );
}

export async function listPublicMenuItems(
  market: Market,
  outletCode: string,
  query: PublicListMenuItemsQuery,
): Promise<PublicMenuItemDto[]> {
  const outlet = await requirePublicOutlet(market, outletCode);
  const outletId = outlet.id;

  if (query.kitchenId) {
    await requirePublicKitchen(market, outletId, query.kitchenId, query);
  }

  const includePreOrderSlots =
    query.orderTiming === "pre_order" && Boolean(query.date);
  const menuItems = await prisma.menuItem.findMany({
    where: publicMenuItemWhere({
      market,
      outletId,
      query,
      kitchenId: query.kitchenId,
      categoryId: query.categoryId,
      foodType: query.foodType,
      dietaryTag: query.dietaryTag,
      search: query.search,
    }),
    include: {
      category: true,
      preOrderSlotItems: {
        where: activePreOrderSlotItemWhere({
          outletId,
          date: query.date,
        }),
        include: { slot: true },
        orderBy: [{ createdAt: "asc" }],
      },
    },
    orderBy: publicMenuItemsOrderBy(query.sort),
  });

  return menuItems.map((menuItem) =>
    toPublicMenuItemDto(menuItem, { includePreOrderSlots }),
  );
}

export async function getPublicMenuItem(
  market: Market,
  params: PublicMenuItemParams,
): Promise<PublicMenuItemDto> {
  const outlet = await requirePublicOutlet(market, params.outletCode);

  return toPublicMenuItemDto(
    await requirePublicMenuItem(market, outlet.id, params),
  );
}

export async function listPublicPreOrderSlots(
  market: Market,
  outletCode: string,
  query: PublicListPreOrderSlotsQuery,
): Promise<PublicPreOrderSlotDto[]> {
  const outlet = await requirePublicOutlet(market, outletCode);
  const outletId = outlet.id;

  const preOrderQuery: PublicCatalogModeQuery = { orderTiming: "pre_order" };

  if (query.kitchenId) {
    await requirePublicKitchen(
      market,
      outletId,
      query.kitchenId,
      preOrderQuery,
    );
  }

  const slots = await prisma.preOrderSlot.findMany({
    where: {
      outletId,
      kitchenId: query.kitchenId,
      fulfillmentDate: parseCatalogDate(query.date),
      isActive: true,
      outlet: {
        market,
        isActive: true,
      },
    },
    include: {
      items: {
        where: {
          isActive: true,
          menuItem: publicMenuItemWhere({
            market,
            outletId,
            query: { ...preOrderQuery, date: query.date },
            kitchenId: query.kitchenId,
          }),
        },
        select: { id: true },
      },
    },
    orderBy: [{ fulfillmentDate: "asc" }, { name: "asc" }],
  });

  return slots.map(toPublicPreOrderSlotDto);
}

export async function validatePublicCart(
  market: Market,
  outletCode: string,
  body: PublicCartValidateRequest,
): Promise<PublicCartValidationDto> {
  const outlet = await requirePublicOutletMetadata(market, outletCode);
  const normalizedItems = normalizeCartItems(body.items);
  const itemIds = normalizedItems.map((item) => item.menuItemId);

  const menuItems = itemIds.length
    ? await prisma.menuItem.findMany({
        where: {
          id: { in: itemIds },
          ...publicMenuItemWhere({
            market,
            outletId: outlet.id,
            query: {
              orderTiming: body.orderTiming,
              fulfillmentType: body.fulfillmentType,
              date: body.date,
            },
          }),
        },
        include: { category: true },
      })
    : [];

  const menuItemsById = new Map(menuItems.map((item) => [item.id, item]));
  const lines: PublicCartValidatedLineDto[] = [];
  const unavailableItems: PublicCartValidationDto["unavailableItems"] = [];

  for (const item of normalizedItems) {
    const menuItem = menuItemsById.get(item.menuItemId);

    if (!menuItem) {
      unavailableItems.push({
        menuItemId: item.menuItemId,
        reason: "Item is no longer available for this outlet or fulfillment type.",
      });
      continue;
    }

    lines.push(toPublicCartValidatedLineDto(menuItem, item.quantity));
  }

  const subtotalMinor = lines.reduce((sum, line) => sum + line.lineTotalMinor, 0);
  const minimumOrderMinor = minimumOrderMinorForFulfillment(
    outlet,
    body.fulfillmentType,
  );

  return {
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
    },
    currencyCode: lines[0]?.currencyCode ?? marketCurrencyCode(market),
    lines,
    unavailableItems,
    subtotalMinor,
    minimumOrderMinor,
    minimumOrderMet: subtotalMinor >= minimumOrderMinor,
  };
}

export async function getPublicCatalogHome(
  market: Market,
  outletCode: string,
  query: PublicCatalogHomeQuery,
): Promise<PublicCatalogHomeDto> {
  const outlet = await requirePublicOutletMetadata(market, outletCode);
  const outletId = outlet.id;

  const includePreOrderSlots =
    query.orderTiming === "pre_order" && Boolean(query.date);

  const [kitchens, featuredMenuItems] = await Promise.all([
    prisma.kitchen
      .findMany({
        where: publicKitchenWhere(market, outletId, query),
        include: { brand: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      })
      .then((rows) =>
        Promise.all(rows.map((kitchen) => toPublicKitchenDto(market, query, kitchen))),
      ),
    prisma.menuItem.findMany({
      where: publicMenuItemWhere({
        market,
        outletId,
        query,
      }),
      include: {
        category: true,
        preOrderSlotItems: {
          where: activePreOrderSlotItemWhere({
            outletId,
            date: query.date,
          }),
          include: { slot: true },
          orderBy: [{ createdAt: "asc" }],
        },
      },
      orderBy: publicMenuItemsOrderBy(undefined),
      take: 6,
    }),
  ]);

  const bannerRow = await prisma.outletBanner.findFirst({
    where: {
      outletId,
      isActive: true,
    },
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });

  const featuredItems = featuredMenuItems.map((menuItem) =>
    toPublicMenuItemDto(menuItem, {
      includePreOrderSlots,
    }),
  );

  return {
    outlet,
    kitchens,
    featuredItems,
    banner: bannerRow
      ? {
          id: bannerRow.id,
          imageUrl: bannerRow.imageUrl,
          mobileImageUrl: bannerRow.mobileImageUrl,
          linkUrl: bannerRow.clickUrl,
          displayOrder: bannerRow.sortOrder,
        }
      : null,
  };
}
