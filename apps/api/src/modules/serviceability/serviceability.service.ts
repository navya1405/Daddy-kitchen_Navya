import { prisma, type Market } from "@repo/db";
import type {
  PublicServiceabilityRequest,
  PublicServiceabilityResultDto,
} from "@repo/shared";

type DecimalLike = { toNumber(): number };

type DeliveryZoneRecord = {
  id: string;
  type: "postal_code" | "radius" | "polygon";
  code: string;
  radiusKm: DecimalLike | null;
  polygon: unknown | null;
  feeMinor: number;
  minimumOrderMinor: number;
  estimatedMinutes: number | null;
  sortOrder: number;
  isDefault: boolean;
};

type OutletRecord = {
  id: string;
  code: string;
  name: string;
  latitude: DecimalLike | null;
  longitude: DecimalLike | null;
  defaultDeliveryRadiusKm: DecimalLike | null;
  deliveryZones: DeliveryZoneRecord[];
};

type MatchCandidate = {
  outlet: PublicServiceabilityResultDto["outlet"] extends infer T
    ? Exclude<T, null | undefined>
    : never;
  zone: PublicServiceabilityResultDto["zone"] extends infer T
    ? Exclude<T, null | undefined>
    : never;
  distanceKm: number;
  zoneSortOrder: number;
};

const SERVICEABILITY_REASONS = {
  noActiveOutlet: "No active outlet is available for this market.",
  noMatchingPostalCode: "No active outlet serves this postal code yet.",
  noMatchingLocation: "No active outlet serves this location yet.",
  selectedOutletUnavailable: "Selected outlet is not available.",
  selectedOutletMismatch:
    "Selected outlet does not serve this delivery location.",
} as const;

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

function haversineKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function readPoint(
  value: unknown,
): { latitude: number; longitude: number } | null {
  if (Array.isArray(value) && value.length >= 2) {
    const [longitude, latitude] = value;
    if (typeof latitude === "number" && typeof longitude === "number") {
      return { latitude, longitude };
    }
  }

  if (typeof value === "object" && value !== null) {
    const candidate = value as {
      lat?: unknown;
      lng?: unknown;
      latitude?: unknown;
      longitude?: unknown;
    };
    const latitude =
      typeof candidate.latitude === "number"
        ? candidate.latitude
        : typeof candidate.lat === "number"
          ? candidate.lat
          : null;
    const longitude =
      typeof candidate.longitude === "number"
        ? candidate.longitude
        : typeof candidate.lng === "number"
          ? candidate.lng
          : null;

    if (latitude !== null && longitude !== null) {
      return { latitude, longitude };
    }
  }

  return null;
}

function pointInRing(
  point: { latitude: number; longitude: number },
  ring: Array<{ latitude: number; longitude: number }>,
) {
  let inside = false;

  for (
    let index = 0, previous = ring.length - 1;
    index < ring.length;
    previous = index++
  ) {
    const current = ring[index];
    const prior = ring[previous];

    if (!current || !prior) {
      continue;
    }

    const intersects =
      current.latitude > point.latitude !== prior.latitude > point.latitude &&
      point.longitude <
        ((prior.longitude - current.longitude) *
          (point.latitude - current.latitude)) /
          (prior.latitude - current.latitude || Number.EPSILON) +
          current.longitude;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

function readPolygonRings(
  polygon: unknown,
): Array<Array<{ latitude: number; longitude: number }>> {
  if (!polygon) {
    return [];
  }

  if (typeof polygon === "object" && polygon !== null) {
    const geoJson = polygon as { type?: unknown; coordinates?: unknown };

    if (geoJson.type === "Polygon" && Array.isArray(geoJson.coordinates)) {
      return geoJson.coordinates
        .map((ring) =>
          Array.isArray(ring)
            ? ring
                .map(readPoint)
                .filter(
                  (point): point is { latitude: number; longitude: number } =>
                    point !== null,
                )
            : [],
        )
        .filter((ring) => ring.length >= 3);
    }

    if (geoJson.type === "MultiPolygon" && Array.isArray(geoJson.coordinates)) {
      return geoJson.coordinates.flatMap((polygonRings) =>
        Array.isArray(polygonRings)
          ? polygonRings
              .map((ring) =>
                Array.isArray(ring)
                  ? ring
                      .map(readPoint)
                      .filter(
                        (
                          point,
                        ): point is { latitude: number; longitude: number } =>
                          point !== null,
                      )
                  : [],
              )
              .filter((ring) => ring.length >= 3)
          : [],
      );
    }
  }

  if (!Array.isArray(polygon)) {
    return [];
  }

  const rings = polygon
    .map((ring) =>
      Array.isArray(ring)
        ? ring
            .map(readPoint)
            .filter(
              (point): point is { latitude: number; longitude: number } =>
                point !== null,
            )
        : [],
    )
    .filter((ring) => ring.length >= 3);

  return rings;
}

function pointInPolygon(
  point: { latitude: number; longitude: number },
  polygon: unknown,
) {
  const [outerRing, ...holes] = readPolygonRings(polygon);

  if (!outerRing || !pointInRing(point, outerRing)) {
    return false;
  }

  return !holes.some((ring) => pointInRing(point, ring));
}

function toZoneDto(zone: DeliveryZoneRecord): MatchCandidate["zone"] {
  return {
    id: zone.id,
    type: zone.type,
    feeMinor: zone.feeMinor,
    minimumOrderMinor: zone.minimumOrderMinor,
    estimatedMinutes: zone.estimatedMinutes,
  };
}

function toDefaultRadiusZone(outlet: OutletRecord): MatchCandidate["zone"] {
  const defaultZone = outlet.deliveryZones.find((zone) => zone.isDefault);

  return {
    id: defaultZone?.id ?? outlet.id,
    type: "radius",
    feeMinor: defaultZone?.feeMinor ?? 0,
    minimumOrderMinor: defaultZone?.minimumOrderMinor ?? 0,
    estimatedMinutes: defaultZone?.estimatedMinutes ?? null,
  };
}

function toOutletDto(outlet: OutletRecord): MatchCandidate["outlet"] {
  return {
    id: outlet.id,
    code: outlet.code,
    name: outlet.name,
  };
}

function normalizePostalCode(market: Market, value?: string) {
  if (!value) {
    return null;
  }

  if (market === "IN") {
    const normalized = value.replace(/\s+/g, "");

    return /^\d{6}$/.test(normalized) ? normalized : null;
  }

  const normalized = value.trim().toUpperCase().replace(/\s+/g, " ");

  return normalized.length > 0 ? normalized : null;
}

function getInputPoint(input: PublicServiceabilityRequest) {
  if (
    typeof input.latitude !== "number" ||
    typeof input.longitude !== "number"
  ) {
    return null;
  }

  return {
    latitude: input.latitude,
    longitude: input.longitude,
  };
}

function getOutletPoint(outlet: OutletRecord) {
  const latitude = outlet.latitude?.toNumber();
  const longitude = outlet.longitude?.toNumber();

  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return null;
  }

  return { latitude, longitude };
}

function findOutletMatch(
  market: Market,
  outlet: OutletRecord,
  input: PublicServiceabilityRequest,
): MatchCandidate | null {
  const normalizedPostalCode = normalizePostalCode(market, input.postalCode);
  const outletPoint = getOutletPoint(outlet);
  const inputPoint = getInputPoint(input);
  const distanceKm =
    outletPoint && inputPoint ? haversineKm(outletPoint, inputPoint) : 0;

  if (normalizedPostalCode) {
    const zone = outlet.deliveryZones.find(
      (deliveryZone) =>
        deliveryZone.type === "postal_code" &&
        normalizePostalCode(market, deliveryZone.code) === normalizedPostalCode,
    );

    if (!zone) {
      return null;
    }

    return {
      outlet: toOutletDto(outlet),
      zone: toZoneDto(zone),
      distanceKm,
      zoneSortOrder: zone.sortOrder,
    };
  }

  if (!outletPoint || !inputPoint) {
    return null;
  }

  for (const zone of outlet.deliveryZones) {
    if (zone.type === "radius") {
      const radiusKm =
        zone.radiusKm?.toNumber() ?? outlet.defaultDeliveryRadiusKm?.toNumber();

      if (typeof radiusKm === "number" && distanceKm <= radiusKm) {
        return {
          outlet: toOutletDto(outlet),
          zone: toZoneDto(zone),
          distanceKm,
          zoneSortOrder: zone.sortOrder,
        };
      }
    }

    if (zone.type === "polygon" && pointInPolygon(inputPoint, zone.polygon)) {
      return {
        outlet: toOutletDto(outlet),
        zone: toZoneDto(zone),
        distanceKm,
        zoneSortOrder: zone.sortOrder,
      };
    }
  }

  const defaultRadiusKm = outlet.defaultDeliveryRadiusKm?.toNumber();

  if (typeof defaultRadiusKm === "number" && distanceKm <= defaultRadiusKm) {
    return {
      outlet: toOutletDto(outlet),
      zone: toDefaultRadiusZone(outlet),
      distanceKm,
      zoneSortOrder: Number.MAX_SAFE_INTEGER,
    };
  }

  return null;
}

function findBestMatch(
  market: Market,
  outlets: OutletRecord[],
  input: PublicServiceabilityRequest,
) {
  return outlets
    .map((outlet) => findOutletMatch(market, outlet, input))
    .filter((match): match is MatchCandidate => match !== null)
    .sort(
      (left, right) =>
        left.distanceKm - right.distanceKm ||
        left.zoneSortOrder - right.zoneSortOrder,
    )[0];
}

export async function resolveServiceability(
  market: Market,
  input: PublicServiceabilityRequest,
): Promise<PublicServiceabilityResultDto> {
  const outlets = (await prisma.outlet.findMany({
    where: {
      market,
      isActive: true,
    },
    orderBy: [{ name: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      latitude: true,
      longitude: true,
      defaultDeliveryRadiusKm: true,
      deliveryZones: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          type: true,
          code: true,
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
  })) as OutletRecord[];

  if (outlets.length === 0) {
    return {
      serviceable: false,
      reason: SERVICEABILITY_REASONS.noActiveOutlet,
      outlet: null,
      zone: null,
    };
  }

  const selectedOutlet = input.outletCode
    ? outlets.find((outlet) => outlet.code === input.outletCode)
    : null;

  if (input.outletCode && !selectedOutlet) {
    return {
      serviceable: false,
      reason: SERVICEABILITY_REASONS.selectedOutletUnavailable,
      outlet: null,
      zone: null,
    };
  }

  const bestMatch = findBestMatch(
    market,
    selectedOutlet ? [selectedOutlet] : outlets,
    input,
  );

  if (!bestMatch) {
    const unrestrictedMatch = selectedOutlet
      ? findBestMatch(market, outlets, input)
      : null;

    return {
      serviceable: false,
      reason: unrestrictedMatch
        ? SERVICEABILITY_REASONS.selectedOutletMismatch
        : input.postalCode
          ? SERVICEABILITY_REASONS.noMatchingPostalCode
          : SERVICEABILITY_REASONS.noMatchingLocation,
      outlet: null,
      zone: null,
    };
  }

  return {
    serviceable: true,
    outlet: bestMatch.outlet,
    zone: bestMatch.zone,
  };
}
