import { prisma, type Market, type Prisma } from "@repo/db";
import type {
  PublicOutletMetadataDto,
  PublicOutletStatusDto,
} from "@repo/shared";

import { NotFoundError } from "@/errors/not-found-error.js";
import { evaluateOutletAvailability } from "@/modules/outlet-availability/outlet-availability.js";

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
      paymentSettings: true,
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

export async function getOutletStatusByCode(
  market: Market,
  code: string,
): Promise<PublicOutletStatusDto> {
  const outlet = await prisma.outlet.findFirst({
    where: { code, market },
    select: {
      code: true,
      isActive: true,
      timezone: true,
      operatingHours: true,
      orderingOverride: true,
      orderingOverrideUntil: true,
      updatedAt: true,
      deliveryZones: {
        where: { isActive: true },
        select: { id: true },
        take: 1,
      },
      kitchens: {
        where: {
          isActive: true,
          status: "open",
          isAcceptingOrders: true,
        },
        select: {
          acceptsInstant: true,
          menuItems: {
            where: { isActive: true, isAvailable: true },
            select: {
              isDeliveryAvailable: true,
              isPickupAvailable: true,
            },
            take: 25,
          },
        },
      },
    },
  });

  if (!outlet) {
    throw new NotFoundError("Outlet not found.");
  }

  const openKitchens = outlet.kitchens.filter(
    (kitchen) => kitchen.acceptsInstant,
  );
  const hasDeliveryZone = outlet.deliveryZones.length > 0;
  const availability = evaluateOutletAvailability(outlet);
  const instantOpen = availability.instantOrderingOpen;

  return {
    code: outlet.code,
    active: outlet.isActive,
    open: instantOpen && openKitchens.length > 0,
    deliveryAvailable:
      instantOpen &&
      hasDeliveryZone &&
      openKitchens.some((kitchen) =>
        kitchen.menuItems.some((item) => item.isDeliveryAvailable),
      ),
    pickupAvailable:
      instantOpen &&
      openKitchens.some((kitchen) =>
        kitchen.menuItems.some((item) => item.isPickupAvailable),
      ),
    availability,
    updatedAt: outlet.updatedAt.toISOString(),
  };
}
