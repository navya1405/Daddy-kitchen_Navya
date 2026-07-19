import {
  getPrismaContext,
  getPrismaUser,
  Prisma,
  prisma,
  type AuditActorType,
  type Market,
} from "@repo/db";
import {
  OutletOperatingHoursSchema,
  type AdminCreateOutletInput,
  type AdminGrantOutletAccessInput,
  type AdminUpdateOutletInput,
  type AdminUserSearchQuery,
  type AdminUserSearchResponseDto,
  type BasicUserDto,
  type OutletDto,
  type OutletMembershipDto,
  type ProtectedSuperAdminData,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";
import { notifyAdminAccessGranted } from "@/modules/notifications/notification-events.js";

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
    operatingHours: OutletOperatingHoursSchema.safeParse(outlet.operatingHours).data ?? null,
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

  const deletedAt = new Date();
  const deletedBy = getPrismaUser();
  const data = { deletedAt, deletedBy };

  await prisma.$transaction(async (tx) => {
    const [
      menuItems,
      categories,
      kitchens,
      deliveryZones,
      outletBanners,
      memberships,
    ] = await Promise.all([
      tx.menuItem.findMany({
        where: { deletedAt: null, kitchen: { outletId } },
        select: { id: true },
      }),
      tx.category.findMany({
        where: { deletedAt: null, kitchen: { outletId } },
        select: { id: true },
      }),
      tx.kitchen.findMany({
        where: { deletedAt: null, outletId },
        select: { id: true },
      }),
      tx.deliveryZone.findMany({
        where: { deletedAt: null, outletId },
        select: { id: true },
      }),
      tx.outletBanner.findMany({
        where: { deletedAt: null, outletId },
        select: { id: true },
      }),
      tx.userMembership.findMany({
        where: { deletedAt: null, outletId },
        select: { id: true },
      }),
    ]);

    await tx.menuItem.updateMany({
      where: { deletedAt: null, kitchen: { outletId } },
      data,
    });
    await tx.category.updateMany({
      where: { deletedAt: null, kitchen: { outletId } },
      data,
    });
    await tx.kitchen.updateMany({
      where: { deletedAt: null, outletId },
      data,
    });
    await tx.deliveryZone.updateMany({
      where: { deletedAt: null, outletId },
      data,
    });
    await tx.outletBanner.updateMany({
      where: { deletedAt: null, outletId },
      data,
    });
    await tx.userMembership.updateMany({
      where: { deletedAt: null, outletId },
      data,
    });
    await tx.outlet.update({ where: { id: outletId }, data });
    await tx.auditLog.createMany({
      data: createSoftDeleteAuditRows(market, [
        { entityType: "MenuItem", ids: menuItems.map(({ id }) => id) },
        { entityType: "Category", ids: categories.map(({ id }) => id) },
        { entityType: "Kitchen", ids: kitchens.map(({ id }) => id) },
        { entityType: "DeliveryZone", ids: deliveryZones.map(({ id }) => id) },
        { entityType: "OutletBanner", ids: outletBanners.map(({ id }) => id) },
        { entityType: "UserMembership", ids: memberships.map(({ id }) => id) },
        { entityType: "Outlet", ids: [outletId] },
      ]),
    });
  });

  return { success: true };
}

function createSoftDeleteAuditRows(
  market: Market,
  entities: Array<{ entityType: string; ids: string[] }>,
) {
  const context = getPrismaContext();
  const actorType: AuditActorType = context.userId ? "user" : "system";

  return entities.flatMap(({ entityType, ids }) =>
    ids.map((entityId) => ({
      actorUserId: context.userId,
      actorType,
      market,
      module: "soft-delete",
      action: "SOFT_DELETE",
      entityType,
      entityId,
      requestId: context.requestId ?? null,
    })),
  );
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

  void notifyAdminAccessGranted({
    market,
    membershipId: membership.id,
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

/**
 * Paginated account lookup for superadmin tools that attach an action to a
 * specific registered user (e.g. issuing an account-bound gift card). Matches
 * on email only; soft-deleted accounts are excluded by the client extension.
 */
export async function searchUsers(
  query: AdminUserSearchQuery,
): Promise<AdminUserSearchResponseDto> {
  const where: Prisma.UserWhereInput = {
    emailVerified: true,
    ...(query.search
      ? { email: { contains: query.search, mode: "insensitive" } }
      : {}),
  };

  const [total, rows] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { email: "asc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.ceil(total / query.pageSize),
    users: rows.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt.toISOString(),
    })),
  };
}

async function requireOutletInMarket(outletId: string, market: Market) {
  const outlet = await prisma.outlet.findUnique({ where: { id: outletId } });

  if (!outlet || outlet.market !== market) {
    throw new NotFoundError("Outlet not found.");
  }

  return outlet;
}
