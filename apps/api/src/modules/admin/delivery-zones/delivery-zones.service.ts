import { Prisma, prisma, type Market } from "@repo/db";
import type {
  AdminBulkCreatePostalDeliveryZonesDto,
  AdminBulkCreatePostalDeliveryZonesInput,
  AdminCreateDeliveryZoneInput,
  AdminDeliveryZoneDto,
  AdminUpdateDeliveryZoneInput,
} from "@repo/shared";

import { ConflictError } from "@/errors/conflict-error.js";
import { NotFoundError } from "@/errors/not-found-error.js";
import { ValidationError } from "@/errors/validation-error.js";
import { resolveAdminOutletId } from "@/modules/admin/catalog/helpers.js";
import type { AuthorizationContext } from "@/modules/auth/authorization.service.js";

type DeliveryZoneWithOutlet = Prisma.DeliveryZoneGetPayload<{
  include: { outlet: { select: { code: true; name: true } } };
}>;

function normalizePostalCode(market: Market, value: string) {
  if (market === "IN") {
    return value.replace(/\s+/g, "");
  }

  return value.trim().toUpperCase().replace(/\s+/g, " ");
}

function normalizeZoneCode(
  market: Market,
  type: AdminCreateDeliveryZoneInput["type"],
  code: string,
) {
  if (type === "postal_code") {
    return normalizePostalCode(market, code);
  }

  return code.trim().toUpperCase().replace(/\s+/g, "_");
}

function toDeliveryZoneDto(zone: DeliveryZoneWithOutlet): AdminDeliveryZoneDto {
  return {
    id: zone.id,
    outletId: zone.outletId,
    outletCode: zone.outlet.code,
    outletName: zone.outlet.name,
    market: zone.market,
    type: zone.type,
    code: zone.code,
    name: zone.name,
    radiusKm: zone.radiusKm?.toNumber() ?? null,
    feeMinor: zone.feeMinor,
    minimumOrderMinor: zone.minimumOrderMinor,
    estimatedMinutes: zone.estimatedMinutes,
    sortOrder: zone.sortOrder,
    isDefault: zone.isDefault,
    isActive: zone.isActive,
    createdAt: zone.createdAt.toISOString(),
    updatedAt: zone.updatedAt.toISOString(),
  };
}

async function getAdminOutlet(
  authorization: AuthorizationContext,
  market: Market,
) {
  const outletId = resolveAdminOutletId(authorization);
  const outlet = await prisma.outlet.findFirst({
    where: { id: outletId, market },
    select: { id: true, code: true, name: true },
  });

  if (!outlet) {
    throw new NotFoundError("Outlet not found for this admin user.");
  }

  return outlet;
}

async function requireDeliveryZoneForOutlet(zoneId: string, outletId: string) {
  const zone = await prisma.deliveryZone.findFirst({
    where: { id: zoneId, outletId },
    include: { outlet: { select: { code: true, name: true } } },
  });

  if (!zone) {
    throw new NotFoundError("Delivery zone not found for this outlet.");
  }

  return zone;
}

async function assertCodeAvailable(
  outletId: string,
  code: string,
  excludeId?: string,
) {
  const existing = await prisma.deliveryZone.findFirst({
    where: {
      outletId,
      code,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("Delivery zone code already exists for this outlet.");
  }
}

function buildCreateData(
  outletId: string,
  market: Market,
  input: AdminCreateDeliveryZoneInput,
) {
  const code = normalizeZoneCode(market, input.type, input.code);

  return {
    outletId,
    market,
    type: input.type,
    code,
    name: input.name.trim(),
    radiusKm: input.type === "radius" ? input.radiusKm : null,
    polygon: Prisma.DbNull,
    feeMinor: input.feeMinor,
    minimumOrderMinor: input.minimumOrderMinor,
    estimatedMinutes: input.estimatedMinutes ?? null,
    sortOrder: input.sortOrder ?? 0,
    isDefault: input.isDefault ?? false,
    isActive: input.isActive,
  };
}

export async function listAdminDeliveryZones(
  authorization: AuthorizationContext,
  market: Market,
): Promise<AdminDeliveryZoneDto[]> {
  const outlet = await getAdminOutlet(authorization, market);
  const zones = await prisma.deliveryZone.findMany({
    where: { outletId: outlet.id },
    include: { outlet: { select: { code: true, name: true } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return zones.map(toDeliveryZoneDto);
}

export async function createAdminDeliveryZone(
  authorization: AuthorizationContext,
  market: Market,
  input: AdminCreateDeliveryZoneInput,
): Promise<AdminDeliveryZoneDto> {
  const outlet = await getAdminOutlet(authorization, market);
  const data = buildCreateData(outlet.id, market, input);
  await assertCodeAvailable(outlet.id, data.code);

  const zone = await prisma.deliveryZone.create({
    data,
    include: { outlet: { select: { code: true, name: true } } },
  });

  return toDeliveryZoneDto(zone);
}

export async function bulkCreatePostalDeliveryZones(
  authorization: AuthorizationContext,
  market: Market,
  input: AdminBulkCreatePostalDeliveryZonesInput,
): Promise<AdminBulkCreatePostalDeliveryZonesDto> {
  const outlet = await getAdminOutlet(authorization, market);
  const uniqueCodes = Array.from(
    new Set(
      input.postalCodes
        .map((code) => normalizePostalCode(market, code))
        .filter((code) => code.length > 0),
    ),
  );
  const existing = await prisma.deliveryZone.findMany({
    where: { outletId: outlet.id, code: { in: uniqueCodes } },
    select: { code: true },
  });
  const existingCodes = new Set(existing.map((zone) => zone.code));
  const creatableCodes = uniqueCodes.filter((code) => !existingCodes.has(code));

  const created = await prisma.$transaction(
    creatableCodes.map((code, index) =>
      prisma.deliveryZone.create({
        data: {
          outletId: outlet.id,
          market,
          type: "postal_code",
          code,
          name: code,
          radiusKm: null,
          polygon: Prisma.DbNull,
          feeMinor: input.feeMinor,
          minimumOrderMinor: input.minimumOrderMinor,
          estimatedMinutes: input.estimatedMinutes ?? null,
          sortOrder: index,
          isDefault: false,
          isActive: input.isActive ?? true,
        },
        include: { outlet: { select: { code: true, name: true } } },
      }),
    ),
  );

  return {
    zones: created.map(toDeliveryZoneDto),
    skippedCodes: uniqueCodes.filter((code) => existingCodes.has(code)),
  };
}

export async function updateAdminDeliveryZone(
  authorization: AuthorizationContext,
  market: Market,
  zoneId: string,
  input: AdminUpdateDeliveryZoneInput,
): Promise<AdminDeliveryZoneDto> {
  const outlet = await getAdminOutlet(authorization, market);
  const existing = await requireDeliveryZoneForOutlet(zoneId, outlet.id);
  const nextType = input.type ?? existing.type;
  const nextCode = input.code
    ? normalizeZoneCode(market, nextType, input.code)
    : existing.code;

  if (nextCode !== existing.code) {
    await assertCodeAvailable(outlet.id, nextCode, zoneId);
  }

  const radiusKm =
    nextType === "radius"
      ? (input.radiusKm ?? existing.radiusKm?.toNumber() ?? null)
      : null;

  if (nextType === "radius" && typeof radiusKm !== "number") {
    throw new ValidationError("Radius zones require radiusKm.");
  }

  const zone = await prisma.deliveryZone.update({
    where: { id: zoneId },
    data: {
      type: nextType,
      code: nextCode,
      name: input.name?.trim(),
      radiusKm,
      feeMinor: input.feeMinor,
      minimumOrderMinor: input.minimumOrderMinor,
      estimatedMinutes:
        input.estimatedMinutes === undefined ? undefined : input.estimatedMinutes,
      sortOrder: input.sortOrder,
      isDefault: input.isDefault,
      isActive: input.isActive,
    },
    include: { outlet: { select: { code: true, name: true } } },
  });

  return toDeliveryZoneDto(zone);
}

export async function deleteAdminDeliveryZone(
  authorization: AuthorizationContext,
  market: Market,
  zoneId: string,
) {
  const outlet = await getAdminOutlet(authorization, market);
  await requireDeliveryZoneForOutlet(zoneId, outlet.id);
  await prisma.deliveryZone.delete({ where: { id: zoneId } });

  return { ok: true };
}
