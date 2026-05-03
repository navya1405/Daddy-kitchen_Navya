import { prisma, type Market, type Prisma } from "@repo/db";
import type { PublicOutletMetadataDto } from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";

import { toPublicOutletMetadataDto } from "./metadata.schemas";

const publicOutletMetadataArgs = {
  select: {
    id: true,
    code: true,
    name: true,
    market: true,
    city: true,
    address: true,
    postalCode: true,
    timezone: true,
    latitude: true,
    longitude: true,
    defaultDeliveryRadiusKm: true,
    operatingHours: true,
    deliveryZones: {
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        type: true,
        code: true,
        name: true,
        radiusKm: true,
        polygon: true,
        feeMinor: true,
        minimumOrderMinor: true,
        estimatedMinutes: true,
        sortOrder: true,
        isDefault: true,
      },
    },
  },
} satisfies Prisma.OutletDefaultArgs;

type PublicOutletMetadataRecord = Prisma.OutletGetPayload<
  typeof publicOutletMetadataArgs
>;

export async function getOutletMetadata(
  market: Market,
): Promise<PublicOutletMetadataDto[]> {
  const outlets = await prisma.outlet.findMany({
    where: {
      market,
      isActive: true,
    },
    orderBy: [{ name: "asc" }, { createdAt: "desc" }],
    ...publicOutletMetadataArgs,
  });

  return outlets.map((outlet) =>
    toPublicOutletMetadataDto(outlet as PublicOutletMetadataRecord),
  );
}

export async function getOutletMetadataByCode(
  market: Market,
  code: string,
): Promise<PublicOutletMetadataDto> {
  const outlet = await prisma.outlet.findFirst({
    where: {
      code,
      market,
      isActive: true,
    },
    ...publicOutletMetadataArgs,
  });

  if (!outlet) {
    throw new NotFoundError("Outlet not found.");
  }

  return toPublicOutletMetadataDto(outlet as PublicOutletMetadataRecord);
}
