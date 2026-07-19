import {
  OutletOperatingHoursSchema,
  normalizeOutletPaymentSettings,
  type PublicOutletMetadataDto,
} from "@repo/shared";

type DecimalLike = {
  toNumber(): number;
};

type DeliveryZoneRecord = {
  id: string;
  type: PublicOutletMetadataDto["deliveryZones"][number]["type"];
  code: string;
  name: string;
  radiusKm: DecimalLike | null;
  polygon: unknown | null;
  feeMinor: number;
  minimumOrderMinor: number;
  estimatedMinutes: number | null;
  sortOrder: number;
  isDefault: boolean;
};

type OutletMetadataRecord = {
  id: string;
  code: string;
  name: string;
  market: PublicOutletMetadataDto["market"];
  city: string | null;
  address: string | null;
  postalCode: string | null;
  timezone: string | null;
  latitude: DecimalLike | null;
  longitude: DecimalLike | null;
  defaultDeliveryRadiusKm: DecimalLike | null;
  operatingHours: unknown | null;
  paymentSettings: unknown | null;
  deliveryZones: DeliveryZoneRecord[];
};

function toDeliveryZoneDto(
  zone: DeliveryZoneRecord,
): PublicOutletMetadataDto["deliveryZones"][number] {
  return {
    id: zone.id,
    type: zone.type,
    code: zone.code,
    name: zone.name,
    radiusKm: zone.radiusKm?.toNumber() ?? null,
    polygon: zone.polygon,
    feeMinor: zone.feeMinor,
    minimumOrderMinor: zone.minimumOrderMinor,
    estimatedMinutes: zone.estimatedMinutes,
    sortOrder: zone.sortOrder,
    isDefault: zone.isDefault,
  };
}

export function toPublicOutletMetadataDto(
  outlet: OutletMetadataRecord,
): PublicOutletMetadataDto {
  return {
    id: outlet.id,
    code: outlet.code,
    name: outlet.name,
    market: outlet.market,
    city: outlet.city,
    address: outlet.address,
    postalCode: outlet.postalCode,
    timezone: outlet.timezone,
    latitude: outlet.latitude?.toNumber() ?? null,
    longitude: outlet.longitude?.toNumber() ?? null,
    defaultDeliveryRadiusKm: outlet.defaultDeliveryRadiusKm?.toNumber() ?? null,
    operatingHours: OutletOperatingHoursSchema.safeParse(outlet.operatingHours).data ?? null,
    paymentSettings: normalizeOutletPaymentSettings(outlet.paymentSettings),
    deliveryZones: outlet.deliveryZones.map(toDeliveryZoneDto),
  };
}
