import { prisma, type Market } from "@repo/db";
import type { PublicOutletMetadataDto } from "@repo/shared";

import { toPublicOutletMetadataDto } from "./metadata.schemas";

export async function getOutletMetadata(
  market: Market,
): Promise<PublicOutletMetadataDto[]> {
  const outlets = await prisma.outlet.findMany({
    where: {
      market,
      isActive: true,
    },
    orderBy: [{ name: "asc" }, { createdAt: "desc" }],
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
  });

  return outlets.map(toPublicOutletMetadataDto);
}
