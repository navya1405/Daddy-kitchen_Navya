import { z } from "zod";

export const kitchenStatusSchema = z.enum(["open", "closed", "pre_order_only"]);
export type KitchenStatus = z.infer<typeof kitchenStatusSchema>;

export const menuItemFoodTypeSchema = z.enum([
  "veg",
  "contains_egg",
  "non_veg",
]);
export type MenuItemFoodType = z.infer<typeof menuItemFoodTypeSchema>;

const trimmedName = (min: number, max: number) =>
  z.string().trim().min(min).max(max);

const optionalDescription = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .optional()
  .transform((value) => (value === "" ? null : value));

const optionalImageUrl = z.union([z.string().trim().url(), z.null()]).optional();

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
  isPreOrderOnly: z.boolean(),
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
});

export const AdminUpdateMenuItemPriceSchema = z.object({
  priceMinor: z.number().int().min(0).max(10_000_000),
});

export const AdminUpdateMenuItemStatusSchema = z.object({
  isActive: z.boolean(),
});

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
