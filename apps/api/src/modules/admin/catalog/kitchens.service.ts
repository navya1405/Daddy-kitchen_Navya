import { Prisma, prisma } from "@repo/db";
import type {
  AdminUpdateKitchenStatusInput,
  KitchenDto,
} from "@repo/shared";

import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import {
  requireKitchenForOutlet,
  resolveAdminOutletId,
} from "@/modules/admin/catalog/helpers.js";

type KitchenWithBrand = Prisma.KitchenGetPayload<{ include: { brand: true } }>;

async function toKitchenDto(kitchen: KitchenWithBrand): Promise<KitchenDto> {
  const [menuItemCount, categoryCount] = await Promise.all([
    prisma.menuItem.count({ where: { kitchenId: kitchen.id } }),
    prisma.category.count({ where: { kitchenId: kitchen.id } }),
  ]);

  return {
    id: kitchen.id,
    outletId: kitchen.outletId,
    brandId: kitchen.brandId,
    brandCode: kitchen.brand.code,
    brandName: kitchen.brand.name,
    name: kitchen.name,
    slug: kitchen.slug,
    stationCode: kitchen.stationCode,
    status: kitchen.status,
    isActive: kitchen.isActive,
    sortOrder: kitchen.sortOrder,
    menuItemCount,
    categoryCount,
    createdAt: kitchen.createdAt.toISOString(),
    updatedAt: kitchen.updatedAt.toISOString(),
  };
}

export async function listAdminKitchens(
  authorization: AuthorizationContext,
): Promise<KitchenDto[]> {
  const outletId = resolveAdminOutletId(authorization);

  const kitchens = await prisma.kitchen.findMany({
    where: { outletId },
    include: { brand: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return Promise.all(kitchens.map(toKitchenDto));
}

export async function updateAdminKitchenStatus(
  authorization: AuthorizationContext,
  kitchenId: string,
  input: AdminUpdateKitchenStatusInput,
): Promise<KitchenDto> {
  const outletId = resolveAdminOutletId(authorization);
  await requireKitchenForOutlet(kitchenId, outletId);

  const updated = await prisma.kitchen.update({
    where: { id: kitchenId },
    data: { status: input.status },
    include: { brand: true },
  });

  return toKitchenDto(updated);
}
