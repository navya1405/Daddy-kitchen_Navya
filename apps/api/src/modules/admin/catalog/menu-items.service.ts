import { Prisma, prisma, type Market } from "@repo/db";
import type {
  AdminCreateMenuItemInput,
  AdminListMenuItemsQuery,
  AdminUpdateMenuItemInput,
  AdminUpdateMenuItemPriceInput,
  AdminUpdateMenuItemStatusInput,
  MenuItemDto,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import {
  requireCategoryForKitchen,
  requireKitchenForOutlet,
  requireMenuItemForOutlet,
  resolveAdminOutletId,
  uniqueKitchenSlug,
} from "@/modules/admin/catalog/helpers.js";

type MenuItemRow = Prisma.MenuItemGetPayload<{
  include: { category: true };
}>;

function toMenuItemDto(menuItem: MenuItemRow): MenuItemDto {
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
    isActive: menuItem.isActive,
    isAvailable: menuItem.isAvailable,
    isPreOrderOnly: menuItem.isPreOrderOnly,
    sortOrder: menuItem.sortOrder,
    createdAt: menuItem.createdAt.toISOString(),
    updatedAt: menuItem.updatedAt.toISOString(),
  };
}

export async function listAdminMenuItems(
  authorization: AuthorizationContext,
  query: AdminListMenuItemsQuery,
): Promise<MenuItemDto[]> {
  const outletId = resolveAdminOutletId(authorization);

  const where: Prisma.MenuItemWhereInput = {
    kitchen: { outletId },
  };

  if (query.kitchenId) {
    await requireKitchenForOutlet(query.kitchenId, outletId);
    where.kitchenId = query.kitchenId;
  }

  if (query.search && query.search.length > 0) {
    where.name = { contains: query.search, mode: "insensitive" };
  }

  if (query.status === "active") {
    where.isActive = true;
  } else if (query.status === "inactive") {
    where.isActive = false;
  } else if (query.status === "pre_order_only") {
    where.isPreOrderOnly = true;
  }

  const menuItems = await prisma.menuItem.findMany({
    where,
    include: { category: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return menuItems.map(toMenuItemDto);
}

export async function createAdminMenuItem(
  authorization: AuthorizationContext,
  market: Market,
  input: AdminCreateMenuItemInput,
): Promise<MenuItemDto> {
  const outletId = resolveAdminOutletId(authorization);
  const kitchen = await requireKitchenForOutlet(input.kitchenId, outletId);
  const category = await requireCategoryForKitchen(
    input.categoryId,
    input.kitchenId,
  );

  const slug = await uniqueKitchenSlug(input.kitchenId, input.name, "menuItem");

  const menuItem = await prisma.menuItem.create({
    data: {
      kitchenId: kitchen.id,
      brandId: kitchen.brandId,
      categoryId: category.id,
      name: input.name,
      slug,
      description: input.description ?? null,
      imageUrl: input.imageUrl ?? null,
      priceMinor: input.priceMinor,
      currencyCode: marketDefaults[market].currency,
      foodType: input.foodType,
      allergens: input.allergens ?? [],
      dietaryTags: input.dietaryTags ?? [],
      isActive: input.isActive ?? true,
    },
    include: { category: true },
  });

  return toMenuItemDto(menuItem);
}

export async function updateAdminMenuItem(
  authorization: AuthorizationContext,
  menuItemId: string,
  input: AdminUpdateMenuItemInput,
): Promise<MenuItemDto> {
  const outletId = resolveAdminOutletId(authorization);
  const existing = await requireMenuItemForOutlet(menuItemId, outletId);

  if (input.categoryId && input.categoryId !== existing.categoryId) {
    await requireCategoryForKitchen(input.categoryId, existing.kitchenId);
  }

  const shouldResetSlug =
    typeof input.name === "string" && input.name.trim() !== existing.name;
  const slug = shouldResetSlug
    ? await uniqueKitchenSlug(
        existing.kitchenId,
        input.name!,
        "menuItem",
        menuItemId,
      )
    : undefined;

  const updated = await prisma.menuItem.update({
    where: { id: menuItemId },
    data: {
      categoryId: input.categoryId ?? undefined,
      name: input.name ?? undefined,
      slug,
      description:
        input.description === undefined ? undefined : input.description,
      imageUrl: input.imageUrl === undefined ? undefined : input.imageUrl,
      priceMinor: input.priceMinor ?? undefined,
      foodType: input.foodType ?? undefined,
      allergens: input.allergens ?? undefined,
      dietaryTags: input.dietaryTags ?? undefined,
      isActive: input.isActive ?? undefined,
    },
    include: { category: true },
  });

  return toMenuItemDto(updated);
}

export async function updateAdminMenuItemPrice(
  authorization: AuthorizationContext,
  menuItemId: string,
  input: AdminUpdateMenuItemPriceInput,
): Promise<MenuItemDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireMenuItemForOutlet(menuItemId, outletId);

  const updated = await prisma.menuItem.update({
    where: { id: menuItemId },
    data: { priceMinor: input.priceMinor },
    include: { category: true },
  });

  return toMenuItemDto(updated);
}

export async function updateAdminMenuItemStatus(
  authorization: AuthorizationContext,
  menuItemId: string,
  input: AdminUpdateMenuItemStatusInput,
): Promise<MenuItemDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireMenuItemForOutlet(menuItemId, outletId);

  const updated = await prisma.menuItem.update({
    where: { id: menuItemId },
    data: { isActive: input.isActive },
    include: { category: true },
  });

  return toMenuItemDto(updated);
}

export async function deleteAdminMenuItem(
  authorization: AuthorizationContext,
  menuItemId: string,
): Promise<{ success: true }> {
  const outletId = resolveAdminOutletId(authorization);
  await requireMenuItemForOutlet(menuItemId, outletId);

  await prisma.menuItem.delete({ where: { id: menuItemId } });

  return { success: true };
}
