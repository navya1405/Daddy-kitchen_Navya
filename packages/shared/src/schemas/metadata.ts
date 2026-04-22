import { z } from "zod";

const marketSchema = z.enum(["UK", "IN"]);

export const PublicDeliveryZoneDtoSchema = z.object({
  id: z.uuid(),
  type: z.enum(["postal_code", "radius", "polygon"]),
  code: z.string(),
  name: z.string(),
  radiusKm: z.number().finite().nullable(),
  polygon: z.unknown().nullable(),
  feeMinor: z.number().int().nonnegative(),
  minimumOrderMinor: z.number().int().nonnegative(),
  estimatedMinutes: z.number().int().nullable(),
  sortOrder: z.number().int(),
  isDefault: z.boolean(),
});

export const PublicOutletMetadataDtoSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  market: marketSchema,
  city: z.string().nullable(),
  address: z.string().nullable(),
  postalCode: z.string().nullable(),
  timezone: z.string().nullable(),
  latitude: z.number().finite().nullable(),
  longitude: z.number().finite().nullable(),
  defaultDeliveryRadiusKm: z.number().finite().nullable(),
  operatingHours: z.unknown().nullable(),
  deliveryZones: z.array(PublicDeliveryZoneDtoSchema),
});

export const publicDeliveryZoneDtoSchema = PublicDeliveryZoneDtoSchema;
export const publicOutletMetadataDtoSchema = PublicOutletMetadataDtoSchema;

export type PublicDeliveryZoneDto = z.infer<typeof PublicDeliveryZoneDtoSchema>;
export type PublicOutletMetadataDto = z.infer<typeof PublicOutletMetadataDtoSchema>;
