import { z } from "zod";

import { PublicOutletMetadataDtoSchema } from "./metadata";
import {
  EffectiveOutletAvailabilityDtoSchema,
  OutletPaymentSettingsSchema,
} from "./organization";

export const kitchenStatusSchema = z.enum(["open", "closed", "pre_order_only"]);
export type KitchenStatus = z.infer<typeof kitchenStatusSchema>;

export const menuItemFoodTypeSchema = z.enum([
  "veg",
  "contains_egg",
  "non_veg",
]);
export type MenuItemFoodType = z.infer<typeof menuItemFoodTypeSchema>;

export const preOrderModeSchema = z.enum(["advance", "pay_later", "both"]);
export type PreOrderMode = z.infer<typeof preOrderModeSchema>;

export const publicPreOrderModeSchema = preOrderModeSchema.extract([
  "advance",
  "pay_later",
]);
export type PublicPreOrderMode = z.infer<typeof publicPreOrderModeSchema>;

export const preOrderDepositTypeSchema = z.enum(["fixed_amount", "percentage"]);
export type PreOrderDepositType = z.infer<typeof preOrderDepositTypeSchema>;

// Catalog placement chosen when adding a menu item to a template/slot. Drives
// the item's global MenuItem flags: "preorder_and_delivery" keeps the item in
// the normal catalog (isPreOrderOnly = false); "preorder_only" hides it from
// instant ordering (isPreOrderOnly = true). Both set preOrderMode.
export const preOrderCatalogAvailabilitySchema = z.enum([
  "preorder_and_delivery",
  "preorder_only",
]);
export type PreOrderCatalogAvailability = z.infer<
  typeof preOrderCatalogAvailabilitySchema
>;

export const publicOrderTimingSchema = z.enum(["instant", "pre_order"]);
export type PublicOrderTiming = z.infer<typeof publicOrderTimingSchema>;

export const publicFulfillmentTypeSchema = z.enum([
  "delivery",
  "pickup",
  "walk_in",
]);
export type PublicFulfillmentType = z.infer<typeof publicFulfillmentTypeSchema>;

export const publicMenuItemSortSchema = z.enum([
  "default",
  "price_asc",
  "price_desc",
  "name_asc",
  "name_desc",
]);
export type PublicMenuItemSort = z.infer<typeof publicMenuItemSortSchema>;

const trimmedName = (min: number, max: number) =>
  z.string().trim().min(min).max(max);

const optionalDescription = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .optional()
  .transform((value) => (value === "" ? null : value));

const optionalImageUrl = z
  .union([z.string().trim().url(), z.null()])
  .optional();
const publicCatalogDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected date in YYYY-MM-DD format.");
const publicOutletCodeParam = PublicOutletMetadataDtoSchema.shape.code
  .trim()
  .min(2)
  .max(32)
  .regex(/^[A-Za-z0-9-]+$/, {
    message: "Outlet code must use letters, numbers, and hyphens only.",
  });

const modeToFulfillmentType = (
  mode: "delivery" | "takeaway" | undefined,
): PublicFulfillmentType | undefined => {
  if (mode === "delivery") return "delivery";
  if (mode === "takeaway") return "pickup";
  return undefined;
};

const PublicCatalogModeQuerySchema = z
  .object({
    orderTiming: publicOrderTimingSchema.optional(),
    fulfillmentType: publicFulfillmentTypeSchema.optional(),
    mode: z.enum(["delivery", "takeaway"]).optional(),
    date: publicCatalogDate.optional(),
    slot: z.string().trim().min(1).max(80).optional(),
  })
  .superRefine((query, context) => {
    const orderTiming = query.orderTiming ?? "instant";
    const fulfillmentType =
      query.fulfillmentType ?? modeToFulfillmentType(query.mode);

    if (orderTiming === "instant" && !fulfillmentType) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "fulfillmentType is required for instant orders.",
        path: ["fulfillmentType"],
      });
    }

    if (orderTiming === "instant" && query.date) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "date is only supported for pre-order catalog queries.",
        path: ["date"],
      });
    }

    if (orderTiming === "instant" && query.slot) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "slot is only supported for pre-order catalog queries.",
        path: ["slot"],
      });
    }

    if (orderTiming === "pre_order" && !query.date) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "date is required for pre-order catalog queries.",
        path: ["date"],
      });
    }
  })
  .transform((query) => {
    const orderTiming = query.orderTiming ?? "instant";
    const fulfillmentType =
      query.fulfillmentType ??
      modeToFulfillmentType(query.mode) ??
      (orderTiming === "instant" ? "delivery" : undefined);

    return {
      orderTiming,
      fulfillmentType,
      ...(query.date ? { date: query.date } : {}),
      ...(query.slot ? { slot: query.slot } : {}),
    };
  });

export const KitchenDtoSchema = z.object({
  id: z.string().uuid(),
  outletId: z.string().uuid(),
  brandId: z.string().uuid(),
  brandCode: z.string(),
  brandName: z.string(),
  name: z.string(),
  slug: z.string(),
  stationCode: z.string().nullable(),
  status: kitchenStatusSchema,
  isActive: z.boolean(),
  sortOrder: z.number().int(),
  menuItemCount: z.number().int(),
  categoryCount: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminUpdateKitchenStatusSchema = z.object({
  status: kitchenStatusSchema,
});

export const kitchenIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export type KitchenDto = z.infer<typeof KitchenDtoSchema>;
export type AdminUpdateKitchenStatusInput = z.infer<
  typeof AdminUpdateKitchenStatusSchema
>;

export const PublicKitchenDtoSchema = z.object({
  id: z.string().uuid(),
  outletId: z.string().uuid(),
  brandId: z.string().uuid(),
  brandCode: z.string(),
  brandName: z.string(),
  brandLogoUrl: z.string().url().nullable(),
  name: z.string(),
  slug: z.string(),
  status: kitchenStatusSchema,
  sortOrder: z.number().int(),
  acceptsPreOrders: z.boolean(),
  menuItemCount: z.number().int(),
  categoryCount: z.number().int(),
});

export const publicOutletParamsSchema = z.object({
  outletCode: publicOutletCodeParam,
});

export const PublicListKitchensQuerySchema = PublicCatalogModeQuerySchema;

export type PublicKitchenDto = z.infer<typeof PublicKitchenDtoSchema>;
export type PublicListKitchensQuery = z.infer<
  typeof PublicListKitchensQuerySchema
>;

export const CategoryDtoSchema = z.object({
  id: z.string().uuid(),
  kitchenId: z.string().uuid(),
  brandId: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  menuItemCount: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminCreateCategorySchema = z.object({
  name: trimmedName(2, 60),
  description: optionalDescription,
  sortOrder: z.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

export const AdminUpdateCategorySchema = z.object({
  name: trimmedName(2, 60).optional(),
  description: optionalDescription,
  sortOrder: z.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

export const kitchenCategoryParamsSchema = z.object({
  kitchenId: z.string().uuid(),
});

export const kitchenCategoryIdParamsSchema = z.object({
  kitchenId: z.string().uuid(),
  categoryId: z.string().uuid(),
});

export type CategoryDto = z.infer<typeof CategoryDtoSchema>;
export type AdminCreateCategoryInput = z.infer<
  typeof AdminCreateCategorySchema
>;
export type AdminUpdateCategoryInput = z.infer<
  typeof AdminUpdateCategorySchema
>;

export const PublicCategoryDtoSchema = z.object({
  id: z.string().uuid(),
  kitchenId: z.string().uuid(),
  brandId: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  sortOrder: z.number().int(),
  menuItemCount: z.number().int(),
});

export const publicKitchenCategoryParamsSchema = z.object({
  outletCode: publicOutletCodeParam,
  kitchenId: z.string().uuid(),
});

export const PublicListCategoriesQuerySchema = PublicCatalogModeQuerySchema;

export const PublicListOutletCategoriesQuerySchema =
  PublicCatalogModeQuerySchema.and(
    z.object({
      kitchenIds: z
        .string()
        .trim()
        .min(1)
        .max(800)
        .optional()
        .transform((value) =>
          value
            ? Array.from(
                new Set(
                  value
                    .split(",")
                    .map((id) => id.trim())
                    .filter((id) => id.length > 0),
                ),
              )
            : undefined,
        )
        .pipe(z.array(z.string().uuid()).max(40).optional()),
    }),
  );

export type PublicCategoryDto = z.infer<typeof PublicCategoryDtoSchema>;
export type PublicListCategoriesQuery = z.infer<
  typeof PublicListCategoriesQuerySchema
>;
export type PublicListOutletCategoriesQuery = z.infer<
  typeof PublicListOutletCategoriesQuerySchema
>;

export const MenuItemDtoSchema = z.object({
  id: z.string().uuid(),
  kitchenId: z.string().uuid(),
  brandId: z.string().uuid(),
  categoryId: z.string().uuid(),
  categoryName: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string().url().nullable(),
  priceMinor: z.number().int(),
  currencyCode: z.string(),
  foodType: menuItemFoodTypeSchema,
  allergens: z.array(z.string()),
  dietaryTags: z.array(z.string()),
  isActive: z.boolean(),
  isAvailable: z.boolean(),
  isDeliveryAvailable: z.boolean(),
  isPickupAvailable: z.boolean(),
  isWalkInAvailable: z.boolean(),
  isPreOrderOnly: z.boolean(),
  preOrderMode: preOrderModeSchema.nullable(),
  availableFromDate: z.string().nullable(),
  availableToDate: z.string().nullable(),
  sortOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const menuItemStatusFilterSchema = z.enum([
  "all",
  "active",
  "inactive",
  "pre_order_only",
]);

export const AdminListMenuItemsQuerySchema = z.object({
  kitchenId: z.string().uuid().optional(),
  search: z.string().trim().max(80).optional(),
  status: menuItemStatusFilterSchema.optional(),
});

export const PublicMenuItemDtoSchema = z.object({
  id: z.string().uuid(),
  kitchenId: z.string().uuid(),
  brandId: z.string().uuid(),
  categoryId: z.string().uuid(),
  categoryName: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string().url().nullable(),
  priceMinor: z.number().int(),
  currencyCode: z.string(),
  foodType: menuItemFoodTypeSchema,
  allergens: z.array(z.string()),
  dietaryTags: z.array(z.string()),
  // false = shown greyed-out and non-orderable (temporarily out of stock).
  isAvailable: z.boolean(),
  isDeliveryAvailable: z.boolean(),
  isPickupAvailable: z.boolean(),
  isWalkInAvailable: z.boolean(),
  isPreOrderOnly: z.boolean(),
  preOrderMode: preOrderModeSchema.nullable(),
  availableFromDate: z.string().nullable(),
  availableToDate: z.string().nullable(),
  sortOrder: z.number().int(),
  preOrderSlots: z
    .array(
      z.object({
        id: z.string().uuid(),
        slotId: z.string().uuid(),
        code: z.string(),
        name: z.string(),
        fulfillmentDate: z.string(),
        mode: preOrderModeSchema,
        depositType: preOrderDepositTypeSchema.nullable(),
        depositValueMinor: z.number().int().nullable(),
        depositBasisPoints: z.number().int().nullable(),
        orderCutoffAt: z.string().nullable(),
        amendmentCutoffAt: z.string().nullable(),
      }),
    )
    .optional(),
});

export const PublicListMenuItemsQuerySchema = PublicCatalogModeQuerySchema.and(
  z.object({
    kitchenId: z.string().uuid().optional(),
    categoryId: z.string().uuid().optional(),
    search: z.string().trim().max(80).optional(),
    foodType: menuItemFoodTypeSchema.optional(),
    dietaryTag: z.string().trim().max(40).optional(),
    sort: publicMenuItemSortSchema.optional(),
  }),
);

export const PublicListPreOrderSlotsQuerySchema = z.object({
  kitchenId: z.string().uuid().optional(),
  date: publicCatalogDate.optional(),
});

export const PublicPreorderQuerySchema = z.object({
  date: publicCatalogDate,
  slot: z.string().trim().min(1).max(80).optional(),
});

export const PublicPreorderHomeQuerySchema = z.object({
  date: publicCatalogDate.optional(),
  slot: z.string().trim().min(1).max(80).optional(),
});

export const PublicUpcomingPreOrderSlotsQuerySchema = z.object({
  fromDate: publicCatalogDate.optional(),
});

export const PublicPreorderSearchQuerySchema = PublicPreorderQuerySchema.and(
  z.object({ q: z.string().trim().min(1).max(80) }),
);

export const PublicCatalogHomeQuerySchema = PublicCatalogModeQuerySchema;
export const PublicHomepageBootstrapQuerySchema =
  PublicCatalogHomeQuerySchema.and(
    z.object({ outletCode: publicOutletCodeParam.optional() }),
  );

export const PublicPreOrderSlotDtoSchema = z.object({
  id: z.string().uuid(),
  outletId: z.string().uuid(),
  kitchenId: z.string().uuid().nullable(),
  code: z.string(),
  name: z.string(),
  slotTime: z.string().nullable(),
  fulfillmentDate: z.string(),
  orderCutoffAt: z.string().nullable(),
  amendmentCutoffAt: z.string().nullable(),
  cancellationWindowHours: z.number().int().nullable(),
  advanceCapacity: z.number().int().nullable(),
  payLaterCapacity: z.number().int().nullable(),
  remainingAdvanceSlots: z.number().int().nonnegative().nullable(),
  remainingPayLaterSlots: z.number().int().nonnegative().nullable(),
  isBookingOpen: z.boolean(),
  bookingClosedReason: z.string().nullable(),
  cutoffLabel: z.string().nullable(),
  cancellationLabel: z.string().nullable(),
  itemCount: z.number().int(),
});

export const publicMenuItemParamsSchema = z.object({
  outletCode: publicOutletCodeParam,
  kitchenId: z.string().uuid(),
  slug: z.string().trim().min(1).max(160),
});

export const publicKitchenSlugParamsSchema = z.object({
  outletCode: publicOutletCodeParam,
  kitchenSlug: z.string().trim().min(1).max(160),
});

export const PublicHomeBannerDtoSchema = z.object({
  id: z.string().uuid(),
  title: z.string().nullable(),
  imageUrl: z.string().url(),
  mobileImageUrl: z.string().url().nullable(),
  linkUrl: z.string().url().nullable(),
  displayOrder: z.number().int(),
});

export const PublicHomeOfferDtoSchema = z.object({
  id: z.string().uuid(),
  imageUrl: z.string().url(),
  linkUrl: z.string().url().nullable(),
  altText: z.string().nullable(),
  displayOrder: z.number().int(),
});

export const PublicHomeCategoryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  kitchenId: z.string().uuid(),
  kitchenSlug: z.string(),
  imageUrl: z.string().url().nullable(),
});

export const PublicCatalogHomeDtoSchema = z.object({
  outlet: PublicOutletMetadataDtoSchema,
  kitchens: z.array(PublicKitchenDtoSchema),
  featuredItems: z.array(PublicMenuItemDtoSchema),
  categories: z.array(PublicHomeCategoryDtoSchema),
  banners: z.array(PublicHomeBannerDtoSchema),
  offers: z.array(PublicHomeOfferDtoSchema),
});

export const PublicKitchenMenuDtoSchema = z.object({
  outlet: PublicOutletMetadataDtoSchema,
  kitchen: PublicKitchenDtoSchema,
  categories: z.array(PublicCategoryDtoSchema),
  menuItems: z.array(PublicMenuItemDtoSchema),
});

export const PublicHomepageBootstrapDtoSchema = z.object({
  outlets: z.array(PublicOutletMetadataDtoSchema),
  selectedOutlet: PublicOutletMetadataDtoSchema.nullable(),
  home: PublicCatalogHomeDtoSchema.nullable(),
});

export const PublicPreorderHomeDtoSchema = z.object({
  outlet: PublicOutletMetadataDtoSchema,
  kitchens: z.array(PublicKitchenDtoSchema),
  availableSlots: z.array(PublicPreOrderSlotDtoSchema),
});

export const PublicUpcomingPreOrderSlotsDtoSchema = z.object({
  slots: z.array(PublicPreOrderSlotDtoSchema),
});

export const PublicPreorderKitchenMenuDtoSchema = z.object({
  outlet: PublicOutletMetadataDtoSchema,
  kitchen: PublicKitchenDtoSchema,
  categories: z.array(PublicCategoryDtoSchema),
  menuItems: z.array(PublicMenuItemDtoSchema),
  eligibleSlots: z.array(PublicPreOrderSlotDtoSchema),
});

// Per-item quantity ceiling. Kept deliberately low to blunt the spam/abuse
// vector where a single line item (e.g. 99×) inflates an order to hundreds of
// pounds. Shared so the cart UI, the checkout quote, and order creation agree.
export const MAX_ITEM_QUANTITY = 20;

export const PublicCartValidateItemSchema = z.object({
  menuItemId: z.string().uuid(),
  preOrderSlotItemId: z.string().uuid().optional(),
  quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY),
  note: z
    .string()
    .trim()
    .max(250)
    .nullable()
    .optional()
    .transform((value) => (value === "" ? null : value)),
});

export const PublicCartValidateRequestSchema = PublicCatalogModeQuerySchema.and(
  z.object({
    preOrderMode: publicPreOrderModeSchema.optional(),
    items: z.array(PublicCartValidateItemSchema).max(100),
  }),
).superRefine((body, context) => {
  if (body.orderTiming !== "pre_order") {
    if (body.preOrderMode) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "preOrderMode is only supported for pre-order cart validation.",
        path: ["preOrderMode"],
      });
    }

    for (const [index, item] of body.items.entries()) {
      if (!item.preOrderSlotItemId) continue;
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "preOrderSlotItemId is only supported for pre-order cart validation.",
        path: ["items", index, "preOrderSlotItemId"],
      });
    }
    return;
  }

  if (!body.date) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "date is required for pre-order cart validation.",
      path: ["date"],
    });
  }
  if (!body.slot) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "slot is required for pre-order cart validation.",
      path: ["slot"],
    });
  }
  if (!body.preOrderMode) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "preOrderMode is required for pre-order cart validation.",
      path: ["preOrderMode"],
    });
  }
});

export const PublicCartValidatedLineDtoSchema = z.object({
  menuItemId: z.string().uuid(),
  preOrderSlotItemId: z.string().uuid().nullable().optional(),
  kitchenId: z.string().uuid(),
  brandId: z.string().uuid(),
  name: z.string(),
  quantity: z.number().int().min(1),
  unitPriceMinor: z.number().int().nonnegative(),
  lineTotalMinor: z.number().int().nonnegative(),
  currencyCode: z.string(),
  available: z.boolean(),
  issues: z.array(z.string()),
});

export const PublicCartUnavailableItemDtoSchema = z.object({
  menuItemId: z.string().uuid(),
  reason: z.string(),
});

export const PublicCartValidationDtoSchema = z.object({
  outlet: z.object({
    id: z.string().uuid(),
    code: z.string(),
    name: z.string(),
    paymentSettings: OutletPaymentSettingsSchema,
  }),
  availability: EffectiveOutletAvailabilityDtoSchema,
  currencyCode: z.string(),
  lines: z.array(PublicCartValidatedLineDtoSchema),
  unavailableItems: z.array(PublicCartUnavailableItemDtoSchema),
  subtotalMinor: z.number().int().nonnegative(),
  minimumOrderMinor: z.number().int().nonnegative(),
  minimumOrderMet: z.boolean(),
});

export const AdminCreateMenuItemSchema = z.object({
  kitchenId: z.string().uuid(),
  categoryId: z.string().uuid(),
  name: trimmedName(2, 120),
  description: optionalDescription,
  imageUrl: optionalImageUrl,
  priceMinor: z.number().int().min(0).max(10_000_000),
  foodType: menuItemFoodTypeSchema,
  allergens: z.array(z.string().trim().max(40)).max(20).optional(),
  dietaryTags: z.array(z.string().trim().max(40)).max(20).optional(),
  isActive: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  isDeliveryAvailable: z.boolean().optional(),
  isPickupAvailable: z.boolean().optional(),
  isWalkInAvailable: z.boolean().optional(),
  isPreOrderOnly: z.boolean().optional(),
  preOrderMode: preOrderModeSchema.nullable().optional(),
  availableFromDate: publicCatalogDate.nullable().optional(),
  availableToDate: publicCatalogDate.nullable().optional(),
});

export const AdminUpdateMenuItemSchema = z.object({
  categoryId: z.string().uuid().optional(),
  name: trimmedName(2, 120).optional(),
  description: optionalDescription,
  imageUrl: optionalImageUrl,
  priceMinor: z.number().int().min(0).max(10_000_000).optional(),
  foodType: menuItemFoodTypeSchema.optional(),
  allergens: z.array(z.string().trim().max(40)).max(20).optional(),
  dietaryTags: z.array(z.string().trim().max(40)).max(20).optional(),
  isActive: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  isDeliveryAvailable: z.boolean().optional(),
  isPickupAvailable: z.boolean().optional(),
  isWalkInAvailable: z.boolean().optional(),
  isPreOrderOnly: z.boolean().optional(),
  preOrderMode: preOrderModeSchema.nullable().optional(),
  availableFromDate: publicCatalogDate.nullable().optional(),
  availableToDate: publicCatalogDate.nullable().optional(),
});

export const AdminPreOrderSlotItemDtoSchema = z.object({
  id: z.string().uuid(),
  slotId: z.string().uuid(),
  menuItemId: z.string().uuid(),
  menuItemName: z.string(),
  mode: preOrderModeSchema,
  depositType: preOrderDepositTypeSchema.nullable(),
  depositValueMinor: z.number().int().nonnegative().nullable(),
  depositBasisPoints: z.number().int().nonnegative().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// 24-hour clock, "HH:mm". On a slot this is the fulfillment time of day in the
// outlet timezone; on a template publish it is also resolved against that zone.
export const slotTimeOfDay = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "slotTime must be in HH:mm format");

export const AdminPreOrderSlotDtoSchema = z.object({
  id: z.string().uuid(),
  outletId: z.string().uuid(),
  kitchenId: z.string().uuid().nullable(),
  kitchenName: z.string().nullable(),
  code: z.string(),
  name: z.string(),
  templateId: z.string().uuid().nullable(),
  fulfillmentDate: z.string(),
  slotTime: z.string().nullable(),
  orderCutoffAt: z.string().nullable(),
  amendmentCutoffAt: z.string().nullable(),
  cancellationWindowHours: z.number().int().nonnegative().nullable(),
  advanceCapacity: z.number().int().nonnegative().nullable(),
  payLaterCapacity: z.number().int().nonnegative().nullable(),
  // Live booking breakdown from non-cancelled PreOrder rows on this slot.
  // remaining* is null when the matching capacity is uncapped (null).
  advanceBooked: z.number().int().nonnegative(),
  payLaterBooked: z.number().int().nonnegative(),
  remainingAdvanceSlots: z.number().int().nonnegative().nullable(),
  remainingPayLaterSlots: z.number().int().nonnegative().nullable(),
  isActive: z.boolean(),
  itemCount: z.number().int().nonnegative(),
  items: z.array(AdminPreOrderSlotItemDtoSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminListPreOrderSlotsQuerySchema = z.object({
  kitchenId: z.string().uuid().optional(),
  date: publicCatalogDate.optional(),
  includeInactive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

const optionalDateTime = z
  .string()
  .datetime({ offset: true })
  .nullable()
  .optional();

export const AdminCreatePreOrderSlotSchema = z.object({
  kitchenId: z.string().uuid().nullable().optional(),
  code: z.string().trim().min(2).max(60),
  name: trimmedName(2, 120),
  fulfillmentDate: publicCatalogDate,
  slotTime: slotTimeOfDay.nullable().optional(),
  orderCutoffAt: optionalDateTime,
  amendmentCutoffAt: optionalDateTime,
  cancellationWindowHours: z.number().int().nonnegative().nullable().optional(),
  advanceCapacity: z.number().int().nonnegative().nullable().optional(),
  payLaterCapacity: z.number().int().nonnegative().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const AdminUpdatePreOrderSlotSchema = z.object({
  kitchenId: z.string().uuid().nullable().optional(),
  code: z.string().trim().min(2).max(60).optional(),
  name: trimmedName(2, 120).optional(),
  fulfillmentDate: publicCatalogDate.optional(),
  slotTime: slotTimeOfDay.nullable().optional(),
  orderCutoffAt: optionalDateTime,
  amendmentCutoffAt: optionalDateTime,
  cancellationWindowHours: z.number().int().nonnegative().nullable().optional(),
  advanceCapacity: z.number().int().nonnegative().nullable().optional(),
  payLaterCapacity: z.number().int().nonnegative().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const AdminCreatePreOrderSlotItemSchema = z.object({
  menuItemId: z.string().uuid(),
  mode: preOrderModeSchema,
  depositType: preOrderDepositTypeSchema.nullable().optional(),
  depositValueMinor: z.number().int().nonnegative().nullable().optional(),
  depositBasisPoints: z.number().int().min(0).max(10_000).nullable().optional(),
  isActive: z.boolean().optional(),
  // When set, also updates the underlying MenuItem's catalog flags so the item
  // is onboarded to pre-order directly from the picker. Omitted = no flag change.
  catalogAvailability: preOrderCatalogAvailabilitySchema.optional(),
});

export const AdminUpdatePreOrderSlotItemSchema = z.object({
  mode: preOrderModeSchema.optional(),
  depositType: preOrderDepositTypeSchema.nullable().optional(),
  depositValueMinor: z.number().int().nonnegative().nullable().optional(),
  depositBasisPoints: z.number().int().min(0).max(10_000).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const adminPreOrderSlotIdParamsSchema = z.object({
  slotId: z.string().uuid(),
});

export const adminPreOrderSlotItemIdParamsSchema = z.object({
  slotId: z.string().uuid(),
  itemId: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Pre-order dashboard
//
// Capacity-visibility widget for the admin overview: upcoming published slots
// with their live fill rate and the revenue committed via advance deposits.
// `advanceRevenueMinor` sums PreOrder.advanceDueMinor for non-cancelled
// bookings; fill rate is null when a slot has no capacity cap to measure
// against.
// ---------------------------------------------------------------------------

export const AdminPreOrderDashboardQuerySchema = z.object({
  kitchenId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export const AdminPreOrderDashboardSlotDtoSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  kitchenName: z.string().nullable(),
  fulfillmentDate: z.string(),
  slotTime: z.string().nullable(),
  advanceCapacity: z.number().int().nonnegative().nullable(),
  payLaterCapacity: z.number().int().nonnegative().nullable(),
  advanceBooked: z.number().int().nonnegative(),
  payLaterBooked: z.number().int().nonnegative(),
  totalCapacity: z.number().int().nonnegative().nullable(),
  totalBooked: z.number().int().nonnegative(),
  fillPercent: z.number().int().min(0).max(100).nullable(),
  advanceRevenueMinor: z.number().int().nonnegative(),
});

export const AdminPreOrderDashboardDtoSchema = z.object({
  currencyCode: z.string(),
  totalAdvanceRevenueMinor: z.number().int().nonnegative(),
  upcomingSlotCount: z.number().int().nonnegative(),
  slots: z.array(AdminPreOrderDashboardSlotDtoSchema),
});

// ---------------------------------------------------------------------------
// Pre-order templates
//
// A template is a dateless, reusable pre-order definition. Cutoffs are stored as
// RELATIVE offsets (hours before fulfillment); publish resolves them against each
// date and the outlet timezone. `mode`/deposit on the template are the GLOBAL
// DEFAULT; a template item may override them, and null on an item means "inherit".
// ---------------------------------------------------------------------------

export const AdminPreOrderTemplateItemDtoSchema = z.object({
  id: z.string().uuid(),
  templateId: z.string().uuid(),
  menuItemId: z.string().uuid(),
  menuItemName: z.string(),
  mode: preOrderModeSchema.nullable(),
  depositType: preOrderDepositTypeSchema.nullable(),
  depositValueMinor: z.number().int().nonnegative().nullable(),
  depositBasisPoints: z.number().int().nonnegative().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminPreOrderTemplateDtoSchema = z.object({
  id: z.string().uuid(),
  outletId: z.string().uuid(),
  kitchenId: z.string().uuid().nullable(),
  kitchenName: z.string().nullable(),
  code: z.string(),
  name: z.string(),
  mode: preOrderModeSchema,
  depositType: preOrderDepositTypeSchema.nullable(),
  depositValueMinor: z.number().int().nonnegative().nullable(),
  depositBasisPoints: z.number().int().nonnegative().nullable(),
  advanceCapacity: z.number().int().nonnegative().nullable(),
  payLaterCapacity: z.number().int().nonnegative().nullable(),
  bookingCutoffHoursBefore: z.number().int().nonnegative().nullable(),
  amendmentCutoffHoursBefore: z.number().int().nonnegative().nullable(),
  cancellationWindowHours: z.number().int().nonnegative().nullable(),
  isActive: z.boolean(),
  itemCount: z.number().int().nonnegative(),
  lastPublishedAt: z.string().nullable(),
  items: z.array(AdminPreOrderTemplateItemDtoSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminListPreOrderTemplatesQuerySchema = z.object({
  kitchenId: z.string().uuid().optional(),
  includeInactive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export const AdminCreatePreOrderTemplateSchema = z.object({
  kitchenId: z.string().uuid().nullable().optional(),
  code: z.string().trim().min(2).max(60),
  name: trimmedName(2, 120),
  mode: preOrderModeSchema,
  depositType: preOrderDepositTypeSchema.nullable().optional(),
  depositValueMinor: z.number().int().nonnegative().nullable().optional(),
  depositBasisPoints: z.number().int().min(0).max(10_000).nullable().optional(),
  advanceCapacity: z.number().int().nonnegative().nullable().optional(),
  payLaterCapacity: z.number().int().nonnegative().nullable().optional(),
  bookingCutoffHoursBefore: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional(),
  amendmentCutoffHoursBefore: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional(),
  cancellationWindowHours: z.number().int().nonnegative().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const AdminUpdatePreOrderTemplateSchema = z.object({
  kitchenId: z.string().uuid().nullable().optional(),
  code: z.string().trim().min(2).max(60).optional(),
  name: trimmedName(2, 120).optional(),
  mode: preOrderModeSchema.optional(),
  depositType: preOrderDepositTypeSchema.nullable().optional(),
  depositValueMinor: z.number().int().nonnegative().nullable().optional(),
  depositBasisPoints: z.number().int().min(0).max(10_000).nullable().optional(),
  advanceCapacity: z.number().int().nonnegative().nullable().optional(),
  payLaterCapacity: z.number().int().nonnegative().nullable().optional(),
  bookingCutoffHoursBefore: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional(),
  amendmentCutoffHoursBefore: z
    .number()
    .int()
    .nonnegative()
    .nullable()
    .optional(),
  cancellationWindowHours: z.number().int().nonnegative().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const AdminCreatePreOrderTemplateItemSchema = z.object({
  menuItemId: z.string().uuid(),
  mode: preOrderModeSchema.nullable().optional(),
  depositType: preOrderDepositTypeSchema.nullable().optional(),
  depositValueMinor: z.number().int().nonnegative().nullable().optional(),
  depositBasisPoints: z.number().int().min(0).max(10_000).nullable().optional(),
  isActive: z.boolean().optional(),
  // When set, also updates the underlying MenuItem's catalog flags so the item
  // is onboarded to pre-order directly from the picker. Omitted = no flag change.
  catalogAvailability: preOrderCatalogAvailabilitySchema.optional(),
});

export const AdminUpdatePreOrderTemplateItemSchema = z.object({
  mode: preOrderModeSchema.nullable().optional(),
  depositType: preOrderDepositTypeSchema.nullable().optional(),
  depositValueMinor: z.number().int().nonnegative().nullable().optional(),
  depositBasisPoints: z.number().int().min(0).max(10_000).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const AdminPublishPreOrderTemplateDateSchema = z.object({
  fulfillmentDate: publicCatalogDate,
  slotTime: slotTimeOfDay,
  overrides: z
    .object({
      advanceCapacity: z.number().int().nonnegative().nullable().optional(),
      payLaterCapacity: z.number().int().nonnegative().nullable().optional(),
      bookingCutoffHoursBefore: z
        .number()
        .int()
        .nonnegative()
        .nullable()
        .optional(),
      amendmentCutoffHoursBefore: z
        .number()
        .int()
        .nonnegative()
        .nullable()
        .optional(),
      cancellationWindowHours: z
        .number()
        .int()
        .nonnegative()
        .nullable()
        .optional(),
    })
    .optional(),
});

export const AdminPublishPreOrderTemplateSchema = z.object({
  dates: z.array(AdminPublishPreOrderTemplateDateSchema).min(1).max(120),
});

export const AdminPublishPreOrderTemplateResultEntryDtoSchema = z.object({
  fulfillmentDate: z.string(),
  slotTime: z.string(),
  status: z.enum(["created", "skipped", "failed"]),
  slotId: z.string().uuid().nullable(),
  code: z.string().nullable(),
  reason: z.string().nullable(),
});

export const AdminPublishPreOrderTemplateResultDtoSchema = z.object({
  templateId: z.string().uuid(),
  createdCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  failedCount: z.number().int().nonnegative(),
  results: z.array(AdminPublishPreOrderTemplateResultEntryDtoSchema),
});

export const adminPreOrderTemplateIdParamsSchema = z.object({
  templateId: z.string().uuid(),
});

export const adminPreOrderTemplateItemIdParamsSchema = z.object({
  templateId: z.string().uuid(),
  itemId: z.string().uuid(),
});

export const AdminUpdateMenuItemPriceSchema = z.object({
  priceMinor: z.number().int().min(0).max(10_000_000),
});

export const AdminUpdateMenuItemStatusSchema = z
  .object({
    // Whether the item appears on the customer menu at all.
    isActive: z.boolean().optional(),
    // Whether the (active) item is orderable, or shown greyed-out / out of stock.
    isAvailable: z.boolean().optional(),
  })
  .refine(
    (value) => value.isActive !== undefined || value.isAvailable !== undefined,
    { message: "Provide isActive and/or isAvailable." },
  );

export const menuItemIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export type MenuItemDto = z.infer<typeof MenuItemDtoSchema>;
export type MenuItemStatusFilter = z.infer<typeof menuItemStatusFilterSchema>;
export type AdminListMenuItemsQuery = z.infer<
  typeof AdminListMenuItemsQuerySchema
>;
export type AdminCreateMenuItemInput = z.infer<
  typeof AdminCreateMenuItemSchema
>;
export type AdminUpdateMenuItemInput = z.infer<
  typeof AdminUpdateMenuItemSchema
>;
export type AdminUpdateMenuItemPriceInput = z.infer<
  typeof AdminUpdateMenuItemPriceSchema
>;
export type AdminUpdateMenuItemStatusInput = z.infer<
  typeof AdminUpdateMenuItemStatusSchema
>;
export type AdminPreOrderSlotItemDto = z.infer<
  typeof AdminPreOrderSlotItemDtoSchema
>;
export type AdminPreOrderSlotDto = z.infer<typeof AdminPreOrderSlotDtoSchema>;
export type AdminListPreOrderSlotsQuery = z.infer<
  typeof AdminListPreOrderSlotsQuerySchema
>;
export type AdminCreatePreOrderSlotInput = z.infer<
  typeof AdminCreatePreOrderSlotSchema
>;
export type AdminUpdatePreOrderSlotInput = z.infer<
  typeof AdminUpdatePreOrderSlotSchema
>;
export type AdminCreatePreOrderSlotItemInput = z.infer<
  typeof AdminCreatePreOrderSlotItemSchema
>;
export type AdminUpdatePreOrderSlotItemInput = z.infer<
  typeof AdminUpdatePreOrderSlotItemSchema
>;
export type AdminPreOrderSlotIdParams = z.infer<
  typeof adminPreOrderSlotIdParamsSchema
>;
export type AdminPreOrderSlotItemIdParams = z.infer<
  typeof adminPreOrderSlotItemIdParamsSchema
>;
export type AdminPreOrderDashboardQuery = z.infer<
  typeof AdminPreOrderDashboardQuerySchema
>;
export type AdminPreOrderDashboardSlotDto = z.infer<
  typeof AdminPreOrderDashboardSlotDtoSchema
>;
export type AdminPreOrderDashboardDto = z.infer<
  typeof AdminPreOrderDashboardDtoSchema
>;
export type AdminPreOrderTemplateItemDto = z.infer<
  typeof AdminPreOrderTemplateItemDtoSchema
>;
export type AdminPreOrderTemplateDto = z.infer<
  typeof AdminPreOrderTemplateDtoSchema
>;
export type AdminListPreOrderTemplatesQuery = z.infer<
  typeof AdminListPreOrderTemplatesQuerySchema
>;
export type AdminCreatePreOrderTemplateInput = z.infer<
  typeof AdminCreatePreOrderTemplateSchema
>;
export type AdminUpdatePreOrderTemplateInput = z.infer<
  typeof AdminUpdatePreOrderTemplateSchema
>;
export type AdminCreatePreOrderTemplateItemInput = z.infer<
  typeof AdminCreatePreOrderTemplateItemSchema
>;
export type AdminUpdatePreOrderTemplateItemInput = z.infer<
  typeof AdminUpdatePreOrderTemplateItemSchema
>;
export type AdminPublishPreOrderTemplateDate = z.infer<
  typeof AdminPublishPreOrderTemplateDateSchema
>;
export type AdminPublishPreOrderTemplateInput = z.infer<
  typeof AdminPublishPreOrderTemplateSchema
>;
export type AdminPublishPreOrderTemplateResultEntryDto = z.infer<
  typeof AdminPublishPreOrderTemplateResultEntryDtoSchema
>;
export type AdminPublishPreOrderTemplateResultDto = z.infer<
  typeof AdminPublishPreOrderTemplateResultDtoSchema
>;
export type AdminPreOrderTemplateIdParams = z.infer<
  typeof adminPreOrderTemplateIdParamsSchema
>;
export type AdminPreOrderTemplateItemIdParams = z.infer<
  typeof adminPreOrderTemplateItemIdParamsSchema
>;
export type PublicMenuItemDto = z.infer<typeof PublicMenuItemDtoSchema>;
export type PublicListMenuItemsQuery = z.infer<
  typeof PublicListMenuItemsQuerySchema
>;
export type PublicMenuItemParams = z.infer<typeof publicMenuItemParamsSchema>;
export type PublicKitchenSlugParams = z.infer<
  typeof publicKitchenSlugParamsSchema
>;
export type PublicListPreOrderSlotsQuery = z.infer<
  typeof PublicListPreOrderSlotsQuerySchema
>;
export type PublicPreOrderSlotDto = z.infer<typeof PublicPreOrderSlotDtoSchema>;
export type PublicCatalogHomeQuery = z.infer<
  typeof PublicCatalogHomeQuerySchema
>;
export type PublicPreorderQuery = z.infer<typeof PublicPreorderQuerySchema>;
export type PublicPreorderHomeQuery = z.infer<
  typeof PublicPreorderHomeQuerySchema
>;
export type PublicUpcomingPreOrderSlotsQuery = z.infer<
  typeof PublicUpcomingPreOrderSlotsQuerySchema
>;
export type PublicPreorderSearchQuery = z.infer<
  typeof PublicPreorderSearchQuerySchema
>;
export type PublicHomepageBootstrapQuery = z.infer<
  typeof PublicHomepageBootstrapQuerySchema
>;
export type PublicCatalogHomeDto = z.infer<typeof PublicCatalogHomeDtoSchema>;
export type PublicHomeBannerDto = z.infer<typeof PublicHomeBannerDtoSchema>;
export type PublicHomeOfferDto = z.infer<typeof PublicHomeOfferDtoSchema>;
export type PublicHomeCategoryDto = z.infer<typeof PublicHomeCategoryDtoSchema>;
export type PublicKitchenMenuDto = z.infer<typeof PublicKitchenMenuDtoSchema>;
export type PublicPreorderHomeDto = z.infer<typeof PublicPreorderHomeDtoSchema>;
export type PublicUpcomingPreOrderSlotsDto = z.infer<
  typeof PublicUpcomingPreOrderSlotsDtoSchema
>;
export type PublicPreorderKitchenMenuDto = z.infer<
  typeof PublicPreorderKitchenMenuDtoSchema
>;
export type PublicHomepageBootstrapDto = z.infer<
  typeof PublicHomepageBootstrapDtoSchema
>;
export type PublicCartValidateItem = z.infer<
  typeof PublicCartValidateItemSchema
>;
export type PublicCartValidateRequest = z.infer<
  typeof PublicCartValidateRequestSchema
>;
export type PublicCartValidatedLineDto = z.infer<
  typeof PublicCartValidatedLineDtoSchema
>;
export type PublicCartUnavailableItemDto = z.infer<
  typeof PublicCartUnavailableItemDtoSchema
>;
export type PublicCartValidationDto = z.infer<
  typeof PublicCartValidationDtoSchema
>;
