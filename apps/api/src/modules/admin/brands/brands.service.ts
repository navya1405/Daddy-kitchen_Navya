import { prisma, type Market } from "@repo/db";
import type { AdminUpdateBrandInput, BrandDto } from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

type BrandRow = {
  id: string;
  code: string;
  slug: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export async function listAdminBrands(
  authorization: AuthorizationContext,
  market: Market,
): Promise<BrandDto[]> {
  const outletId = resolveAdminOutletId(authorization);

  const brands = await prisma.brand.findMany({
    where: {
      kitchens: { some: { outletId, outlet: { market } } },
      deletedAt: null,
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return brands.map(toBrandDto);
}

export async function updateAdminBrand(
  authorization: AuthorizationContext,
  market: Market,
  brandId: string,
  input: AdminUpdateBrandInput,
): Promise<BrandDto> {
  await requireAdminBrand(authorization, market, brandId);

  const updated = await prisma.brand.update({
    where: { id: brandId },
    data: {
      name: input.name ?? undefined,
      description:
        input.description === undefined ? undefined : input.description,
      logoUrl: input.logoUrl === undefined ? undefined : input.logoUrl,
      sortOrder: input.sortOrder ?? undefined,
      isActive: input.isActive ?? undefined,
    },
  });

  return toBrandDto(updated);
}

async function requireAdminBrand(
  authorization: AuthorizationContext,
  market: Market,
  brandId: string,
) {
  const outletId = resolveAdminOutletId(authorization);
  const brand = await prisma.brand.findFirst({
    where: {
      id: brandId,
      deletedAt: null,
      kitchens: { some: { outletId, outlet: { market } } },
    },
    select: { id: true },
  });

  if (!brand) {
    throw new NotFoundError("Brand not found for this outlet.");
  }

  return brand;
}

function toBrandDto(brand: BrandRow): BrandDto {
  return {
    id: brand.id,
    code: brand.code,
    slug: brand.slug,
    name: brand.name,
    description: brand.description,
    logoUrl: brand.logoUrl,
    sortOrder: brand.sortOrder,
    isActive: brand.isActive,
    createdAt: brand.createdAt.toISOString(),
    updatedAt: brand.updatedAt.toISOString(),
  };
}
