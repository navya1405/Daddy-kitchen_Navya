import { Prisma, prisma, type Market } from "@repo/db";
import type {
  PublicCartValidateRequest,
  PublicCartValidationDto,
  PublicCartValidatedLineDto,
  PublicCatalogHomeDto,
  PublicCatalogHomeQuery,
  PublicCategoryDto,
  PublicFulfillmentType,
  PublicHomepageBootstrapDto,
  PublicHomepageBootstrapQuery,
  PublicKitchenDto,
  PublicKitchenMenuDto,
  PublicKitchenSlugParams,
  PublicListCategoriesQuery,
  PublicListKitchensQuery,
  PublicListMenuItemsQuery,
  PublicListPreOrderSlotsQuery,
  PublicMenuItemDto,
  PublicMenuItemParams,
  PublicMenuItemSort,
  PublicOutletMetadataDto,
  PublicPreOrderSlotDto,
  PublicPreorderHomeDto,
  PublicPreorderHomeQuery,
  PublicPreorderKitchenMenuDto,
  PublicPreorderQuery,
  PublicPreorderSearchQuery,
  PublicUpcomingPreOrderSlotsDto,
  PublicUpcomingPreOrderSlotsQuery,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import { logger, type AppLogger } from "@/lib/logger.js";
import { evaluateOutletAvailability } from "@/modules/outlet-availability/outlet-availability.js";
import { toPublicOutletMetadataDto } from "@/modules/metadata/metadata.schemas";

const publicKitchenStatuses = ["open", "pre_order_only"] as const;

type PublicCatalogModeQuery = {
  orderTiming: PublicListMenuItemsQuery["orderTiming"];
  fulfillmentType?: PublicFulfillmentType;
  date?: string;
  slot?: string;
};

type PublicKitchenRow = Prisma.KitchenGetPayload<{ include: { brand: true } }>;
type PublicCategoryRow = Prisma.CategoryGetPayload<Prisma.CategoryDefaultArgs>;
type PublicPreOrderSlotItemRow = Prisma.PreOrderSlotItemGetPayload<{
  include: { slot: true };
}>;
type PublicCartPreOrderSlotItemRow =
  Prisma.PreOrderSlotItemGetPayload<Prisma.PreOrderSlotItemDefaultArgs>;
type PublicMenuItemRow = Prisma.MenuItemGetPayload<{
  include: {
    category: true;
  };
}> & { preOrderSlotItems?: PublicPreOrderSlotItemRow[] };
type PublicPreOrderSlotRow = Prisma.PreOrderSlotGetPayload<{
  include: { items: { select: { id: true } } };
}>;
type PublicPreOrderSlotBookingCounts = Map<
  string,
  { advance: number; pay_later: number }
>;
type PublicCartMenuItemRow = Prisma.MenuItemGetPayload<{
  include: { category: true };
}> & { preOrderSlotItems?: PublicCartPreOrderSlotItemRow[] };
type PublicKitchenCounts = {
  menuItemCounts: Map<string, number>;
  categoryCounts: Map<string, number>;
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
      orderingOverride: true,
      orderingOverrideUntil: true,
      paymentSettings: true,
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
type CatalogHomeTimingDetails = Record<
  string,
  string | number | boolean | null | undefined
>;

function timingDurationMs(startedAt: bigint) {
  return Number(
    (Number(process.hrtime.bigint() - startedAt) / 1_000_000).toFixed(2),
  );
}

function logCatalogHomeTiming(
  log: AppLogger,
  event: string,
  startedAt: bigint,
  details: CatalogHomeTimingDetails,
) {
  log.debug(
    {
      event,
      durationMs: timingDurationMs(startedAt),
      ...details,
    },
    event,
  );
}

async function timeCatalogHomeStep<T>(
  log: AppLogger,
  event: string,
  details: CatalogHomeTimingDetails,
  task: () => Promise<T>,
  resultDetails: (result: T) => CatalogHomeTimingDetails = () => ({}),
): Promise<T> {
  const startedAt = process.hrtime.bigint();

  try {
    const result = await task();
    logCatalogHomeTiming(log, event, startedAt, {
      ...details,
      ...resultDetails(result),
    });
    return result;
  } catch (error) {
    log.warn(
      {
        event: `${event}.failed`,
        durationMs: timingDurationMs(startedAt),
        ...details,
        err: error,
      },
      `${event}.failed`,
    );
    throw error;
  }
}

function parseCatalogDate(date: string | undefined): Date | undefined {
  return date ? new Date(`${date}T00:00:00.000Z`) : undefined;
}

function toIsoDate(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function toIsoDateTime(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function formatSlotCutoffLabel(value: Date | null): string | null {
  if (!value) return null;
  return `Book by ${value.toISOString()}`;
}

function formatCancellationLabel(hours: number | null): string | null {
  if (hours == null) return null;
  return hours === 1
    ? "Free cancellation until 1 hour before fulfilment"
    : `Free cancellation until ${hours} hours before fulfilment`;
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
  slot?: string;
}): Prisma.PreOrderSlotItemWhereInput {
  return {
    isActive: true,
    slot: {
      outletId: filters.outletId,
      isActive: true,
      fulfillmentDate: parseCatalogDate(filters.date),
      code: filters.slot,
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
  // When true, keep items whose `isAvailable` is false so they can be shown
  // greyed-out and non-orderable in browsing surfaces. They are still filtered
  // by `isActive`, so admin-removed items stay hidden. Never pass this on the
  // cart-validation path — order placement must reject unavailable items.
  includeUnavailable?: boolean;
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
              slot: filters.query.slot,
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
              slot: filters.query.slot,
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
    ...(filters.includeUnavailable ? {} : { isAvailable: true }),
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
  // Unavailable items are shown greyed-out, so always sink them below orderable
  // items regardless of the chosen sort.
  const available: Prisma.MenuItemOrderByWithRelationInput = {
    isAvailable: "desc",
  };
  switch (sort) {
    case "price_asc":
      return [
        available,
        { priceMinor: "asc" },
        { sortOrder: "asc" },
        { name: "asc" },
      ];
    case "price_desc":
      return [
        available,
        { priceMinor: "desc" },
        { sortOrder: "asc" },
        { name: "asc" },
      ];
    case "name_asc":
      return [available, { name: "asc" }];
    case "name_desc":
      return [available, { name: "desc" }];
    default:
      return [available, { sortOrder: "asc" }, { name: "asc" }];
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
): Promise<PublicOutletMetadataDto & Pick<PublicOutletMetadataRecord, "orderingOverride" | "orderingOverrideUntil">> {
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

  const dto = toPublicOutletMetadataDto(outlet as PublicOutletMetadataRecord) as PublicOutletMetadataDto & Pick<PublicOutletMetadataRecord, "orderingOverride" | "orderingOverrideUntil">;
  Object.defineProperties(dto, {
    orderingOverride: { value: outlet.orderingOverride, enumerable: false },
    orderingOverrideUntil: { value: outlet.orderingOverrideUntil, enumerable: false },
  });
  return dto;
}

async function listPublicOutletMetadata(
  market: Market,
): Promise<PublicOutletMetadataDto[]> {
  const outlets = await prisma.outlet.findMany({
    where: {
      market,
      isActive: true,
    },
    orderBy: [{ name: "asc" }, { createdAt: "desc" }],
    ...publicOutletMetadataArgs,
  });

  return outlets.map((outlet) =>
    toPublicOutletMetadataDto(outlet as PublicOutletMetadataRecord),
  );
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

function toPublicKitchenDto(
  kitchen: PublicKitchenRow,
  counts: PublicKitchenCounts,
): PublicKitchenDto {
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
    menuItemCount: counts.menuItemCounts.get(kitchen.id) ?? 0,
    categoryCount: counts.categoryCounts.get(kitchen.id) ?? 0,
  };
}

async function countPublicKitchenContents(
  market: Market,
  outletId: string,
  query: PublicCatalogModeQuery,
  kitchenIds: string[],
): Promise<PublicKitchenCounts> {
  if (kitchenIds.length === 0) {
    return { menuItemCounts: new Map(), categoryCounts: new Map() };
  }

  const [menuItemCounts, categoryCounts] = await Promise.all([
    prisma.menuItem.groupBy({
      by: ["kitchenId"],
      where: {
        ...publicMenuItemWhere({
          market,
          outletId,
          query,
          includeUnavailable: true,
        }),
        kitchenId: { in: kitchenIds },
      },
      _count: { _all: true },
    }),
    prisma.category.groupBy({
      by: ["kitchenId"],
      where: {
        kitchenId: { in: kitchenIds },
        isActive: true,
        menuItems: {
          some: publicMenuItemWhere({
            market,
            outletId,
            query,
            includeUnavailable: true,
          }),
        },
      },
      _count: { _all: true },
    }),
  ]);

  return {
    menuItemCounts: new Map(
      menuItemCounts.map((entry) => [entry.kitchenId, entry._count._all]),
    ),
    categoryCounts: new Map(
      categoryCounts.map((entry) => [entry.kitchenId, entry._count._all]),
    ),
  };
}

async function countActivePreOrdersBySlot(
  slotIds: string[],
): Promise<PublicPreOrderSlotBookingCounts> {
  if (slotIds.length === 0) return new Map();

  const rows = await prisma.preOrder.groupBy({
    by: ["slotId", "mode"],
    where: {
      slotId: { in: slotIds },
      cancelledAt: null,
      order: { cancelledAt: null },
    },
    _count: { _all: true },
  });

  const counts: PublicPreOrderSlotBookingCounts = new Map();
  for (const row of rows) {
    if (!row.slotId) continue;
    const entry = counts.get(row.slotId) ?? { advance: 0, pay_later: 0 };
    if (row.mode === "advance") entry.advance += row._count._all;
    if (row.mode === "pay_later") entry.pay_later += row._count._all;
    counts.set(row.slotId, entry);
  }

  return counts;
}

function toPublicCategoryDtoWithCount(
  category: PublicCategoryRow,
  menuItemCount: number,
): PublicCategoryDto {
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

async function countPublicCategoryMenuItems(
  market: Market,
  outletId: string,
  query: PublicCatalogModeQuery,
  categoryIds: string[],
  kitchenId?: string,
): Promise<Map<string, number>> {
  if (categoryIds.length === 0) {
    return new Map();
  }

  const counts = await prisma.menuItem.groupBy({
    by: ["categoryId"],
    where: {
      ...publicMenuItemWhere({
        market,
        outletId,
        query,
        kitchenId,
        includeUnavailable: true,
      }),
      categoryId: { in: categoryIds },
    },
    _count: { _all: true },
  });

  return new Map(counts.map((entry) => [entry.categoryId, entry._count._all]));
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
    isAvailable: menuItem.isAvailable,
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
          preOrderSlots: (menuItem.preOrderSlotItems ?? []).map((slotItem) => ({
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

function remainingCapacity(
  capacity: number | null,
  booked: number,
): number | null {
  return capacity == null ? null : Math.max(0, capacity - booked);
}

function toPublicPreOrderSlotDto(
  slot: PublicPreOrderSlotRow,
  bookingCounts: PublicPreOrderSlotBookingCounts = new Map(),
  now = new Date(),
): PublicPreOrderSlotDto {
  const counts = bookingCounts.get(slot.id) ?? { advance: 0, pay_later: 0 };
  const remainingAdvanceSlots = remainingCapacity(
    slot.advanceCapacity,
    counts.advance,
  );
  const remainingPayLaterSlots = remainingCapacity(
    slot.payLaterCapacity,
    counts.pay_later,
  );
  const cutoffPassed = Boolean(slot.orderCutoffAt && slot.orderCutoffAt <= now);
  const hasBookableItems = slot.items.length > 0;
  const hasCapacity =
    remainingAdvanceSlots !== 0 || remainingPayLaterSlots !== 0;
  const isBookingOpen = hasBookableItems && !cutoffPassed && hasCapacity;
  const bookingClosedReason = !hasBookableItems
    ? "No active preorder items are attached to this slot."
    : cutoffPassed
      ? "Booking cutoff has passed."
      : !hasCapacity
        ? "This slot is fully booked."
        : null;

  return {
    id: slot.id,
    outletId: slot.outletId,
    kitchenId: slot.kitchenId,
    code: slot.code,
    name: slot.name,
    slotTime: slot.slotTime,
    fulfillmentDate: toIsoDate(slot.fulfillmentDate) ?? "",
    orderCutoffAt: toIsoDateTime(slot.orderCutoffAt),
    amendmentCutoffAt: toIsoDateTime(slot.amendmentCutoffAt),
    cancellationWindowHours: slot.cancellationWindowHours,
    advanceCapacity: slot.advanceCapacity,
    payLaterCapacity: slot.payLaterCapacity,
    remainingAdvanceSlots,
    remainingPayLaterSlots,
    isBookingOpen,
    bookingClosedReason,
    cutoffLabel: formatSlotCutoffLabel(slot.orderCutoffAt),
    cancellationLabel: formatCancellationLabel(slot.cancellationWindowHours),
    itemCount: slot.items.length,
  };
}

function normalizeCartItems(items: PublicCartValidateRequest["items"]) {
  const normalized = new Map<
    string,
    PublicCartValidateRequest["items"][number]
  >();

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
  preOrderSlotItemId: string | null = null,
): PublicCartValidatedLineDto {
  return {
    menuItemId: menuItem.id,
    ...(preOrderSlotItemId ? { preOrderSlotItemId } : {}),
    kitchenId: menuItem.kitchenId,
    brandId: menuItem.brandId,
    name: menuItem.name,
    quantity,
    unitPriceMinor: menuItem.priceMinor,
    lineTotalMinor: menuItem.priceMinor * quantity,
    currencyCode: menuItem.currencyCode,
    available: true,
    issues: [],
  };
}

function preOrderSlotItemSupportsMode(
  slotItem: PublicCartPreOrderSlotItemRow,
  mode: "advance" | "pay_later",
): boolean {
  return slotItem.mode === mode || slotItem.mode === "both";
}

function selectedPreOrderSlotItemForCartLine(
  menuItem: PublicCartMenuItemRow,
  item: PublicCartValidateRequest["items"][number],
  mode: "advance" | "pay_later",
): PublicCartPreOrderSlotItemRow | null {
  const slotItems = menuItem.preOrderSlotItems ?? [];

  if (item.preOrderSlotItemId) {
    const slotItem = slotItems.find(
      (candidate) => candidate.id === item.preOrderSlotItemId,
    );
    return slotItem && preOrderSlotItemSupportsMode(slotItem, mode)
      ? slotItem
      : null;
  }

  return (
    slotItems.find((slotItem) =>
      preOrderSlotItemSupportsMode(slotItem, mode),
    ) ?? null
  );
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
      // Unavailable items still render (greyed-out) on the detail page.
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
  const counts = await countPublicKitchenContents(
    market,
    outlet.id,
    query,
    kitchens.map((kitchen) => kitchen.id),
  );

  return kitchens.map((kitchen) => toPublicKitchenDto(kitchen, counts));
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
        some: publicMenuItemWhere({
          market,
          outletId,
          query,
          kitchenId,
          includeUnavailable: true,
        }),
      },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  const counts = await countPublicCategoryMenuItems(
    market,
    outletId,
    query,
    categories.map((category) => category.id),
    kitchenId,
  );

  return categories.map((category) =>
    toPublicCategoryDtoWithCount(category, counts.get(category.id) ?? 0),
  );
}

export async function listPublicCategoriesForOutlet(
  market: Market,
  outletCode: string,
  query: PublicListCategoriesQuery,
  kitchenIds?: string[],
): Promise<PublicCategoryDto[]> {
  const outlet = await requirePublicOutlet(market, outletCode);
  const outletId = outlet.id;

  const allowedKitchens = await prisma.kitchen.findMany({
    where: {
      ...publicKitchenWhere(market, outletId, query),
      ...(kitchenIds && kitchenIds.length > 0
        ? { id: { in: kitchenIds } }
        : {}),
    },
    select: { id: true },
  });
  const allowedKitchenIds = allowedKitchens.map((kitchen) => kitchen.id);

  if (allowedKitchenIds.length === 0) {
    return [];
  }

  const categories = await prisma.category.findMany({
    where: {
      kitchenId: { in: allowedKitchenIds },
      isActive: true,
      menuItems: {
        some: publicMenuItemWhere({
          market,
          outletId,
          query,
          includeUnavailable: true,
        }),
      },
    },
    orderBy: [{ kitchenId: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });

  const counts = await countPublicCategoryMenuItems(
    market,
    outletId,
    query,
    categories.map((category) => category.id),
  );

  return categories.map((category) =>
    toPublicCategoryDtoWithCount(category, counts.get(category.id) ?? 0),
  );
}

export async function listPublicMenuItems(
  market: Market,
  outletCode: string,
  query: PublicListMenuItemsQuery & { slot?: string },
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
      includeUnavailable: true,
    }),
    include: {
      category: true,
      ...(includePreOrderSlots
        ? {
            preOrderSlotItems: {
              where: activePreOrderSlotItemWhere({
                outletId,
                date: query.date,
                slot: query.slot,
              }),
              include: { slot: true },
              orderBy: [{ createdAt: "asc" }],
            },
          }
        : {}),
    },
    orderBy: publicMenuItemsOrderBy(query.sort),
  });

  return menuItems.map((menuItem) =>
    toPublicMenuItemDto(menuItem as PublicMenuItemRow, {
      includePreOrderSlots,
    }),
  );
}

export async function getPublicKitchenMenu(
  market: Market,
  params: PublicKitchenSlugParams,
  query: PublicCatalogHomeQuery,
): Promise<PublicKitchenMenuDto> {
  const outlet = await requirePublicOutletMetadata(market, params.outletCode);
  const kitchenRow = await prisma.kitchen.findFirst({
    where: {
      ...publicKitchenWhere(market, outlet.id, query),
      slug: params.kitchenSlug,
    },
    include: { brand: true },
  });

  if (!kitchenRow) {
    throw new NotFoundError("Kitchen not found for this outlet.");
  }

  const counts = await countPublicKitchenContents(market, outlet.id, query, [
    kitchenRow.id,
  ]);
  const kitchen = toPublicKitchenDto(kitchenRow, counts);

  const [categories, menuItems] = await Promise.all([
    listPublicCategories(market, params.outletCode, kitchen.id, query),
    listPublicMenuItems(market, params.outletCode, {
      ...query,
      kitchenId: kitchen.id,
    }),
  ]);

  return { outlet, kitchen, categories, menuItems };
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

  const bookingCounts = await countActivePreOrdersBySlot(
    slots.map((slot) => slot.id),
  );

  return slots.map((slot) => toPublicPreOrderSlotDto(slot, bookingCounts));
}

export async function listPublicUpcomingPreOrderSlots(
  market: Market,
  outletCode: string,
  query: PublicUpcomingPreOrderSlotsQuery,
): Promise<PublicUpcomingPreOrderSlotsDto> {
  const outlet = await requirePublicOutlet(market, outletCode);
  const outletId = outlet.id;
  const fromDate =
    parseCatalogDate(query.fromDate) ??
    new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  const preOrderQuery: PublicCatalogModeQuery = { orderTiming: "pre_order" };

  const slots = await prisma.preOrderSlot.findMany({
    where: {
      outletId,
      fulfillmentDate: { gte: fromDate },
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
            query: preOrderQuery,
          }),
        },
        select: { id: true },
      },
    },
    orderBy: [{ fulfillmentDate: "asc" }, { name: "asc" }],
  });

  const bookingCounts = await countActivePreOrdersBySlot(
    slots.map((slot) => slot.id),
  );

  return {
    slots: slots.map((slot) => toPublicPreOrderSlotDto(slot, bookingCounts)),
  };
}

function toPreorderCatalogQuery(
  query: PublicPreorderQuery,
): PublicCatalogHomeQuery & { slot?: string } {
  return {
    orderTiming: "pre_order",
    fulfillmentType: undefined,
    date: query.date,
    ...(query.slot ? { slot: query.slot } : {}),
  };
}

export async function getPublicPreorderHome(
  market: Market,
  outletCode: string,
  query: PublicPreorderHomeQuery,
): Promise<PublicPreorderHomeDto> {
  const outlet = await requirePublicOutletMetadata(market, outletCode);
  const outletId = outlet.id;
  const catalogQuery: PublicCatalogModeQuery = {
    orderTiming: "pre_order",
    date: query.date,
    slot: query.slot,
  };

  const [kitchenRows, availableSlots] = await Promise.all([
    prisma.kitchen.findMany({
      where: {
        ...publicBaseKitchenWhere(market, outletId),
        acceptsPreOrders: true,
        ...(query.date && query.slot
          ? {
              menuItems: {
                some: publicMenuItemWhere({
                  market,
                  outletId,
                  query: catalogQuery,
                }),
              },
            }
          : {}),
      },
      include: { brand: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    listPublicPreOrderSlots(market, outletCode, { date: query.date }),
  ]);

  const counts =
    query.date && query.slot
      ? await countPublicKitchenContents(
          market,
          outletId,
          catalogQuery,
          kitchenRows.map((kitchen) => kitchen.id),
        )
      : {
          menuItemCounts: new Map<string, number>(),
          categoryCounts: new Map<string, number>(),
        };

  const kitchens = kitchenRows.map((kitchen) =>
    toPublicKitchenDto(kitchen, counts),
  );

  return { outlet, kitchens, availableSlots };
}

export async function getPublicPreorderKitchenMenu(
  market: Market,
  params: PublicKitchenSlugParams,
  query: PublicPreorderQuery,
): Promise<PublicPreorderKitchenMenuDto> {
  const catalogQuery = toPreorderCatalogQuery(query);
  const menu = await getPublicKitchenMenu(market, params, catalogQuery);
  const eligibleSlots = await listPublicPreOrderSlots(
    market,
    params.outletCode,
    {
      date: query.date,
      kitchenId: menu.kitchen.id,
    },
  );

  return { ...menu, eligibleSlots };
}

export async function searchPublicPreorderMenuItems(
  market: Market,
  outletCode: string,
  query: PublicPreorderSearchQuery,
): Promise<PublicMenuItemDto[]> {
  return listPublicMenuItems(market, outletCode, {
    ...toPreorderCatalogQuery(query),
    search: query.q,
  });
}

export async function validatePublicCart(
  market: Market,
  outletCode: string,
  body: PublicCartValidateRequest,
): Promise<PublicCartValidationDto> {
  const outlet = await requirePublicOutletMetadata(market, outletCode);
  const normalizedItems = normalizeCartItems(body.items);
  const itemIds = normalizedItems.map((item) => item.menuItemId);
  const isPreOrderCart = body.orderTiming === "pre_order";
  const preOrderDate = isPreOrderCart ? body.date : undefined;
  const preOrderSlotCode = isPreOrderCart ? body.slot : undefined;
  const preOrderMode = isPreOrderCart ? body.preOrderMode : undefined;
  const availability = evaluateOutletAvailability({
    isActive: true,
    timezone: outlet.timezone,
    operatingHours: outlet.operatingHours,
    orderingOverride: outlet.orderingOverride,
    orderingOverrideUntil: outlet.orderingOverrideUntil,
  });
  const orderingAllowed = isPreOrderCart
    ? availability.preorderOrderingOpen
    : availability.instantOrderingOpen;

  const selectedSlot =
    isPreOrderCart && preOrderDate && preOrderSlotCode
      ? await prisma.preOrderSlot.findFirst({
          where: {
            outletId: outlet.id,
            code: preOrderSlotCode,
            fulfillmentDate: parseCatalogDate(preOrderDate),
            isActive: true,
            outlet: {
              market,
              isActive: true,
            },
          },
          select: {
            id: true,
            orderCutoffAt: true,
            advanceCapacity: true,
            payLaterCapacity: true,
          },
        })
      : null;

  let preOrderSlotIssue: string | null = null;
  if (isPreOrderCart && (!preOrderDate || !preOrderSlotCode || !preOrderMode)) {
    preOrderSlotIssue = "Preorder date, slot, and booking mode are required.";
  } else if (isPreOrderCart && !selectedSlot) {
    preOrderSlotIssue = "Selected preorder slot is no longer available.";
  } else if (
    isPreOrderCart &&
    selectedSlot?.orderCutoffAt &&
    selectedSlot.orderCutoffAt <= new Date()
  ) {
    preOrderSlotIssue = "Selected preorder slot booking cutoff has passed.";
  } else if (isPreOrderCart && selectedSlot && preOrderMode) {
    const bookingCounts = await countActivePreOrdersBySlot([selectedSlot.id]);
    const counts = bookingCounts.get(selectedSlot.id) ?? {
      advance: 0,
      pay_later: 0,
    };
    const capacity =
      preOrderMode === "advance"
        ? selectedSlot.advanceCapacity
        : selectedSlot.payLaterCapacity;
    const booked =
      preOrderMode === "advance" ? counts.advance : counts.pay_later;

    if (capacity !== null && booked >= capacity) {
      preOrderSlotIssue = "Selected preorder slot is fully booked.";
    }
  }

  const menuItems = itemIds.length && orderingAllowed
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
              slot: body.slot,
            },
          }),
        },
        include: {
          category: true,
          ...(isPreOrderCart
            ? {
                preOrderSlotItems: {
                  where: activePreOrderSlotItemWhere({
                    outletId: outlet.id,
                    date: body.date,
                    slot: body.slot,
                  }),
                  include: { slot: true },
                },
              }
            : {}),
        },
      })
    : [];

  const menuItemsById = new Map(menuItems.map((item) => [item.id, item]));
  const lines: PublicCartValidatedLineDto[] = [];
  const unavailableItems: PublicCartValidationDto["unavailableItems"] = [];
  const availabilityIssue = orderingAllowed
    ? null
    : availability.reason === "manual_closed"
      ? "Ordering is temporarily closed by the outlet."
      : isPreOrderCart
        ? "Preordering is currently unavailable for this outlet."
        : "The outlet is currently closed for instant orders.";

  for (const item of normalizedItems) {
    if (availabilityIssue) {
      unavailableItems.push({ menuItemId: item.menuItemId, reason: availabilityIssue });
      continue;
    }
    const menuItem = menuItemsById.get(item.menuItemId);

    if (!menuItem) {
      unavailableItems.push({
        menuItemId: item.menuItemId,
        reason:
          "Item is no longer available for this outlet or fulfillment type.",
      });
      continue;
    }

    if (isPreOrderCart) {
      if (preOrderSlotIssue) {
        unavailableItems.push({
          menuItemId: item.menuItemId,
          reason: preOrderSlotIssue,
        });
        continue;
      }

      const slotItem =
        preOrderMode &&
        selectedPreOrderSlotItemForCartLine(menuItem, item, preOrderMode);

      if (!slotItem) {
        unavailableItems.push({
          menuItemId: item.menuItemId,
          reason:
            "Item is not available for the selected preorder slot and booking mode.",
        });
        continue;
      }

      lines.push(
        toPublicCartValidatedLineDto(menuItem, item.quantity, slotItem.id),
      );
      continue;
    }

    lines.push(toPublicCartValidatedLineDto(menuItem, item.quantity));
  }

  const subtotalMinor = lines.reduce(
    (sum, line) => sum + line.lineTotalMinor,
    0,
  );
  const minimumOrderMinor = minimumOrderMinorForFulfillment(
    outlet,
    body.fulfillmentType,
  );

  return {
    outlet: {
      id: outlet.id,
      code: outlet.code,
      name: outlet.name,
      paymentSettings: outlet.paymentSettings,
    },
    availability,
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
  options: { logger?: AppLogger } = {},
): Promise<PublicCatalogHomeDto> {
  const log = options.logger ?? logger;
  const timingContext = {
    market,
    outletCode,
    orderTiming: query.orderTiming,
    fulfillmentType: query.fulfillmentType ?? null,
    hasDate: Boolean(query.date),
  } satisfies CatalogHomeTimingDetails;
  const totalStartedAt = process.hrtime.bigint();

  try {
    const outlet = await timeCatalogHomeStep(
      log,
      "catalog.home.outlet_metadata",
      timingContext,
      () => requirePublicOutletMetadata(market, outletCode),
      (result) => ({
        outletId: result.id,
        deliveryZoneCount: result.deliveryZones.length,
      }),
    );
    return await buildPublicCatalogHomeFromOutlet({
      market,
      outletCode,
      query,
      outlet,
      log,
      timingContext,
      totalStartedAt,
    });
  } catch (error) {
    log.warn(
      {
        event: "catalog.home.total.failed",
        durationMs: timingDurationMs(totalStartedAt),
        ...timingContext,
        err: error,
      },
      "catalog.home.total.failed",
    );
    throw error;
  }
}

async function buildPublicCatalogHomeFromOutlet(options: {
  market: Market;
  outletCode: string;
  query: PublicCatalogHomeQuery;
  outlet: PublicOutletMetadataDto;
  log: AppLogger;
  timingContext: CatalogHomeTimingDetails;
  totalStartedAt: bigint;
}): Promise<PublicCatalogHomeDto> {
  const { market, query, outlet, log, timingContext, totalStartedAt } = options;
  const outletId = outlet.id;

  const [kitchens, featuredMenuItems] = await Promise.all([
    timeCatalogHomeStep(
      log,
      "catalog.home.kitchens_counts",
      { ...timingContext, outletId },
      async () => {
        const rows = await prisma.kitchen.findMany({
          where: publicKitchenWhere(market, outletId, query),
          include: { brand: true },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        });
        const counts = await countPublicKitchenContents(
          market,
          outletId,
          query,
          rows.map((kitchen) => kitchen.id),
        );

        return rows.map((kitchen) => toPublicKitchenDto(kitchen, counts));
      },
      (result) => ({ kitchenCount: result.length }),
    ),
    timeCatalogHomeStep(
      log,
      "catalog.home.featured_items",
      { ...timingContext, outletId },
      () =>
        prisma.menuItem.findMany({
          where: publicMenuItemWhere({
            market,
            outletId,
            query,
          }),
          include: {
            category: true,
          },
          orderBy: publicMenuItemsOrderBy(undefined),
          take: 6,
        }),
      (result) => ({ featuredItemCount: result.length }),
    ),
  ]);

  const kitchenSlugById = new Map(
    kitchens.map((kitchen) => [kitchen.id, kitchen.slug]),
  );
  const kitchenIds = kitchens.map((kitchen) => kitchen.id);

  const [bannerRows, offerRows, categoryRows] = await Promise.all([
    timeCatalogHomeStep(
      log,
      "catalog.home.banner_lookup",
      { ...timingContext, outletId },
      () =>
        prisma.outletBanner.findMany({
          where: {
            outletId,
            isActive: true,
          },
          orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
        }),
      (result) => ({ bannerCount: result.length }),
    ),
    timeCatalogHomeStep(
      log,
      "catalog.home.offer_lookup",
      { ...timingContext, outletId },
      () =>
        prisma.outletOffer.findMany({
          where: {
            outletId,
            isActive: true,
          },
          orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
        }),
      (result) => ({ offerCount: result.length }),
    ),
    timeCatalogHomeStep(
      log,
      "catalog.home.category_lookup",
      { ...timingContext, outletId },
      () =>
        kitchenIds.length === 0
          ? Promise.resolve([])
          : prisma.category.findMany({
              where: {
                kitchenId: { in: kitchenIds },
                isActive: true,
                menuItems: {
                  some: publicMenuItemWhere({ market, outletId, query }),
                },
              },
              include: {
                menuItems: {
                  where: publicMenuItemWhere({ market, outletId, query }),
                  select: { imageUrl: true },
                  orderBy: publicMenuItemsOrderBy(undefined),
                  take: 1,
                },
              },
              orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            }),
      (result) => ({ categoryCount: result.length }),
    ),
  ]);

  const featuredItems = featuredMenuItems.map((menuItem) =>
    toPublicMenuItemDto(menuItem),
  );

  const seenCategoryNames = new Set<string>();
  const categories = categoryRows
    .map((category) => {
      const kitchenSlug = kitchenSlugById.get(category.kitchenId);
      if (!kitchenSlug) return null;
      return {
        id: category.id,
        name: category.name,
        slug: category.slug,
        kitchenId: category.kitchenId,
        kitchenSlug,
        imageUrl: category.menuItems?.[0]?.imageUrl ?? null,
      };
    })
    .filter(
      (category): category is NonNullable<typeof category> =>
        category !== null,
    )
    .filter((category) => {
      const key = category.name.trim().toLowerCase();
      if (seenCategoryNames.has(key)) return false;
      seenCategoryNames.add(key);
      return true;
    })
    .slice(0, 12);

  const result = {
    outlet,
    kitchens,
    featuredItems,
    categories,
    banners: bannerRows.map((bannerRow) => ({
      id: bannerRow.id,
      title: bannerRow.title,
      imageUrl: bannerRow.imageUrl,
      mobileImageUrl: bannerRow.mobileImageUrl,
      linkUrl: bannerRow.clickUrl,
      displayOrder: bannerRow.sortOrder,
    })),
    offers: offerRows.map((offerRow) => ({
      id: offerRow.id,
      imageUrl: offerRow.imageUrl,
      linkUrl: offerRow.clickUrl,
      altText: offerRow.altText,
      displayOrder: offerRow.sortOrder,
    })),
  } satisfies PublicCatalogHomeDto;

  logCatalogHomeTiming(log, "catalog.home.total", totalStartedAt, {
    ...timingContext,
    outletId,
    kitchenCount: kitchens.length,
    featuredItemCount: featuredItems.length,
    categoryCount: categories.length,
    bannerCount: bannerRows.length,
    offerCount: offerRows.length,
  });

  return result;
}

export async function getPublicHomepageBootstrap(
  market: Market,
  query: PublicHomepageBootstrapQuery,
  options: { logger?: AppLogger } = {},
): Promise<PublicHomepageBootstrapDto> {
  const log = options.logger ?? logger;
  const outletCode = query.outletCode ?? null;
  const timingContext = {
    market,
    outletCode,
    orderTiming: query.orderTiming,
    fulfillmentType: query.fulfillmentType ?? null,
    hasDate: Boolean(query.date),
  } satisfies CatalogHomeTimingDetails;
  const totalStartedAt = process.hrtime.bigint();

  const outlets = await timeCatalogHomeStep(
    log,
    "catalog.home.bootstrap_outlets",
    timingContext,
    () => listPublicOutletMetadata(market),
    (result) => ({ outletCount: result.length }),
  );
  const selectedOutlet =
    (outletCode
      ? outlets.find((outlet) => outlet.code === outletCode)
      : null) ??
    outlets[0] ??
    null;

  if (!selectedOutlet) {
    return { outlets, selectedOutlet: null, home: null };
  }

  const home = await buildPublicCatalogHomeFromOutlet({
    market,
    outletCode: selectedOutlet.code,
    query,
    outlet: selectedOutlet,
    log,
    timingContext: {
      ...timingContext,
      outletCode: selectedOutlet.code,
    },
    totalStartedAt,
  });

  return { outlets, selectedOutlet, home };
}
