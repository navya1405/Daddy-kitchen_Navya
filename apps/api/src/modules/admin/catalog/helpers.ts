import { prisma } from "@repo/db";

import { ForbiddenError } from "@/errors/forbidden-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

export function resolveAdminOutletId(
  authorization: AuthorizationContext,
): string {
  const [outlet] = authorization.accessibleOutlets;

  if (!outlet) {
    throw new ForbiddenError(
      "No outlet is accessible to the current admin user.",
    );
  }

  return outlet.id;
}

export async function requireKitchenForOutlet(
  kitchenId: string,
  outletId: string,
) {
  const kitchen = await prisma.kitchen.findFirst({
    where: { id: kitchenId, outletId },
    include: { brand: true },
  });

  if (!kitchen) {
    throw new NotFoundError("Kitchen not found for this outlet.");
  }

  return kitchen;
}

export async function requireCategoryForKitchen(
  categoryId: string,
  kitchenId: string,
) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, kitchenId },
  });

  if (!category) {
    throw new NotFoundError("Category not found for this kitchen.");
  }

  return category;
}

export async function requireMenuItemForOutlet(
  menuItemId: string,
  outletId: string,
) {
  const menuItem = await prisma.menuItem.findFirst({
    where: { id: menuItemId, kitchen: { outletId } },
    include: { category: true },
  });

  if (!menuItem) {
    throw new NotFoundError("Menu item not found for this outlet.");
  }

  return menuItem;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function uniqueKitchenSlug(
  kitchenId: string,
  base: string,
  table: "category" | "menuItem",
  excludeId?: string,
): Promise<string> {
  const root = slugify(base) || "item";
  let candidate = root;
  let suffix = 1;

  while (true) {
    const existing =
      table === "category"
        ? await prisma.category.findFirst({
            where: {
              kitchenId,
              slug: candidate,
              ...(excludeId ? { NOT: { id: excludeId } } : {}),
            },
            select: { id: true },
          })
        : await prisma.menuItem.findFirst({
            where: {
              kitchenId,
              slug: candidate,
              ...(excludeId ? { NOT: { id: excludeId } } : {}),
            },
            select: { id: true },
          });

    if (!existing) {
      return candidate;
    }

    suffix += 1;
    candidate = `${root}-${suffix}`;
  }
}
