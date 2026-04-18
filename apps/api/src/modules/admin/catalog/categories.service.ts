import { Prisma, prisma } from "@repo/db";
import type {
  AdminCreateCategoryInput,
  AdminUpdateCategoryInput,
  CategoryDto,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import {
  requireCategoryForKitchen,
  requireKitchenForOutlet,
  resolveAdminOutletId,
  uniqueKitchenSlug,
} from "@/modules/admin/catalog/helpers.js";

type CategoryRow = Prisma.CategoryGetPayload<Prisma.CategoryDefaultArgs>;

async function toCategoryDto(category: CategoryRow): Promise<CategoryDto> {
  const menuItemCount = await prisma.menuItem.count({
    where: { categoryId: category.id },
  });

  return {
    id: category.id,
    kitchenId: category.kitchenId,
    brandId: category.brandId,
    name: category.name,
    slug: category.slug,
    description: category.description,
    sortOrder: category.sortOrder,
    isActive: category.isActive,
    menuItemCount,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export async function listAdminCategories(
  authorization: AuthorizationContext,
  kitchenId: string,
): Promise<CategoryDto[]> {
  const outletId = resolveAdminOutletId(authorization);
  await requireKitchenForOutlet(kitchenId, outletId);

  const categories = await prisma.category.findMany({
    where: { kitchenId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return Promise.all(categories.map(toCategoryDto));
}

export async function createAdminCategory(
  authorization: AuthorizationContext,
  kitchenId: string,
  input: AdminCreateCategoryInput,
): Promise<CategoryDto> {
  const outletId = resolveAdminOutletId(authorization);
  const kitchen = await requireKitchenForOutlet(kitchenId, outletId);

  const slug = await uniqueKitchenSlug(kitchenId, input.name, "category");

  const category = await prisma.category.create({
    data: {
      kitchenId,
      brandId: kitchen.brandId,
      name: input.name,
      slug,
      description: input.description ?? null,
      sortOrder: input.sortOrder ?? 0,
      isActive: input.isActive ?? true,
    },
  });

  return toCategoryDto(category);
}

export async function updateAdminCategory(
  authorization: AuthorizationContext,
  kitchenId: string,
  categoryId: string,
  input: AdminUpdateCategoryInput,
): Promise<CategoryDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireKitchenForOutlet(kitchenId, outletId);
  const existing = await requireCategoryForKitchen(categoryId, kitchenId);

  const shouldResetSlug =
    typeof input.name === "string" && input.name.trim() !== existing.name;
  const slug = shouldResetSlug
    ? await uniqueKitchenSlug(kitchenId, input.name!, "category", categoryId)
    : undefined;

  const updated = await prisma.category.update({
    where: { id: categoryId },
    data: {
      name: input.name ?? undefined,
      slug,
      description:
        input.description === undefined ? undefined : input.description,
      sortOrder: input.sortOrder ?? undefined,
      isActive: input.isActive ?? undefined,
    },
  });

  return toCategoryDto(updated);
}

export async function deleteAdminCategory(
  authorization: AuthorizationContext,
  kitchenId: string,
  categoryId: string,
): Promise<{ success: true }> {
  const outletId = resolveAdminOutletId(authorization);
  await requireKitchenForOutlet(kitchenId, outletId);
  await requireCategoryForKitchen(categoryId, kitchenId);

  const itemCount = await prisma.menuItem.count({
    where: { categoryId },
  });

  if (itemCount > 0) {
    throw new ConflictError(
      "Cannot delete a category that still has menu items.",
    );
  }

  await prisma.category.delete({ where: { id: categoryId } });

  return { success: true };
}
