import { Prisma, prisma, type Market } from "@repo/db";
import type {
  AdminCreateOutletInput,
  AdminGrantOutletAccessInput,
  AdminUpdateOutletInput,
  BasicUserDto,
  OutletDto,
  OutletMembershipDto,
  ProtectedSuperAdminData,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

function toOutletDto(outlet: {
  id: string;
  code: string;
  name: string;
  market: Market;
  city: string | null;
  address: string | null;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  timezone: string | null;
  latitude: { toNumber(): number } | null;
  longitude: { toNumber(): number } | null;
  defaultDeliveryRadiusKm: { toNumber(): number } | null;
  operatingHours: unknown | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): OutletDto {
  return {
    id: outlet.id,
    code: outlet.code,
    name: outlet.name,
    market: outlet.market,
    city: outlet.city,
    address: outlet.address,
    postalCode: outlet.postalCode,
    phone: outlet.phone,
    email: outlet.email,
    timezone: outlet.timezone,
    latitude: outlet.latitude?.toNumber() ?? null,
    longitude: outlet.longitude?.toNumber() ?? null,
    defaultDeliveryRadiusKm: outlet.defaultDeliveryRadiusKm?.toNumber() ?? null,
    operatingHours: outlet.operatingHours,
    isActive: outlet.isActive,
    createdAt: outlet.createdAt.toISOString(),
    updatedAt: outlet.updatedAt.toISOString(),
  };
}

function toOutletMembershipDto(membership: {
  id: string;
  userId: string;
  outletId: string | null;
  role: OutletMembershipDto["role"];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): OutletMembershipDto {
  return {
    id: membership.id,
    userId: membership.userId,
    outletId: membership.outletId,
    role: membership.role,
    isActive: membership.isActive,
    createdAt: membership.createdAt.toISOString(),
    updatedAt: membership.updatedAt.toISOString(),
  };
}

function toPrismaOperatingHours(
  value: unknown | null | undefined,
): Prisma.InputJsonValue | Prisma.NullTypes.DbNull | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return Prisma.DbNull;
  }

  return value as Prisma.InputJsonValue;
}

function toOutletCreateData(input: AdminCreateOutletInput, market: Market) {
  return {
    ...input,
    market,
    operatingHours: toPrismaOperatingHours(input.operatingHours),
  };
}

function toOutletUpdateData(input: AdminUpdateOutletInput) {
  return {
    ...input,
    operatingHours: toPrismaOperatingHours(input.operatingHours),
  };
}

export function getSuperAdminPing(
  authorization: AuthorizationContext,
  market: Market,
) {
  return {
    message: "Super admin route works",
    market,
    userId: authorization.user.id,
  };
}

export function getSuperAdminDashboard(
  authorization: AuthorizationContext,
  market: Market,
): ProtectedSuperAdminData {
  return {
    message:
      "Super admin authorization passed. Dummy control-center data is ready.",
    market,
    role: "super_admin",
    user: authorization.user,
    accessibleOutlets: authorization.accessibleOutlets,
    controls: [
      "market:overview",
      "outlets:assign",
      "memberships:manage",
      "feature-flags:write",
    ],
  };
}

export async function listOutlets(market: Market): Promise<OutletDto[]> {
  const outlets = await prisma.outlet.findMany({
    where: { market },
    orderBy: { createdAt: "desc" },
  });

  return outlets.map(toOutletDto);
}

export async function createOutlet(
  market: Market,
  input: AdminCreateOutletInput,
): Promise<OutletDto> {
  const existing = await prisma.outlet.findUnique({
    where: { code: input.code },
  });

  if (existing) {
    throw new ConflictError("Outlet code already exists.");
  }

  const outlet = await prisma.outlet.create({
    data: toOutletCreateData(input, market),
  });

  await provisionBrandKitchensForOutlet(outlet.id);

  return toOutletDto(outlet);
}

async function provisionBrandKitchensForOutlet(outletId: string) {
  const brands = await prisma.brand.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, code: true, name: true, slug: true },
  });

  for (const [index, brand] of brands.entries()) {
    const kitchenName = brand.name.endsWith("Kitchen")
      ? brand.name
      : `${brand.name} Kitchen`;

    await prisma.kitchen.upsert({
      where: {
        outletId_brandId: { outletId, brandId: brand.id },
      },
      update: {},
      create: {
        outletId,
        brandId: brand.id,
        name: kitchenName,
        slug: brand.slug,
        stationCode: brand.code.toUpperCase().replace(/[^A-Z0-9]+/g, "_"),
        sortOrder: index,
      },
    });
  }
}

export async function updateOutlet(
  market: Market,
  outletId: string,
  input: AdminUpdateOutletInput,
): Promise<OutletDto> {
  const existing = await requireOutletInMarket(outletId, market);

  if (input.code && input.code !== existing.code) {
    const codeCheck = await prisma.outlet.findUnique({
      where: { code: input.code },
    });

    if (codeCheck) {
      throw new ConflictError("Outlet code already exists.");
    }
  }

  const updated = await prisma.outlet.update({
    where: { id: outletId },
    data: toOutletUpdateData(input),
  });

  return toOutletDto(updated);
}

export async function deleteOutlet(market: Market, outletId: string) {
  await requireOutletInMarket(outletId, market);
  await prisma.outlet.delete({ where: { id: outletId } });

  return { success: true };
}

export async function grantOutletAdminAccess(
  market: Market,
  outletId: string,
  input: AdminGrantOutletAccessInput,
): Promise<OutletMembershipDto> {
  await requireOutletInMarket(outletId, market);

  const user = await prisma.user.findUnique({ where: { id: input.userId } });

  if (!user) {
    throw new NotFoundError("User not found.");
  }

  const membership = await prisma.userMembership.upsert({
    where: {
      userId_role_outletId: {
        userId: input.userId,
        role: input.role,
        outletId,
      },
    },
    update: {
      isActive: true,
    },
    create: {
      userId: input.userId,
      role: input.role,
      outletId,
      isActive: true,
    },
  });

  return toOutletMembershipDto(membership);
}

export async function listUsers(): Promise<BasicUserDto[]> {
  return prisma.user.findMany({
    take: 100,
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });
}

async function requireOutletInMarket(outletId: string, market: Market) {
  const outlet = await prisma.outlet.findUnique({ where: { id: outletId } });

  if (!outlet || outlet.market !== market) {
    throw new NotFoundError("Outlet not found.");
  }

  return outlet;
}
