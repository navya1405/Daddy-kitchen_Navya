import { z } from "zod";

import {
  EffectiveOutletAvailabilityDtoSchema,
  OutletOperatingHoursSchema,
  OutletPaymentSettingsSchema,
} from "./organization";

const marketSchema = z.enum(["UK", "IN"]);
const publicOutletCodeSchema = z
  .string()
  .trim()
  .min(2)
  .max(32)
  .regex(/^[A-Za-z0-9-]+$/, {
    message: "Outlet code must use letters, numbers, and hyphens only.",
  });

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
  operatingHours: OutletOperatingHoursSchema.nullable(),
  paymentSettings: OutletPaymentSettingsSchema,
  deliveryZones: z.array(PublicDeliveryZoneDtoSchema),
});

export const PublicOutletStatusDtoSchema = z.object({
  code: z.string(),
  active: z.boolean(),
  open: z.boolean(),
  deliveryAvailable: z.boolean(),
  pickupAvailable: z.boolean(),
  availability: EffectiveOutletAvailabilityDtoSchema,
  updatedAt: z.string(),
});

export const publicOutletLookupParamsSchema = z.object({
  code: publicOutletCodeSchema,
});

export const publicDeliveryZoneDtoSchema = PublicDeliveryZoneDtoSchema;
export const publicOutletMetadataDtoSchema = PublicOutletMetadataDtoSchema;
export const publicOutletStatusDtoSchema = PublicOutletStatusDtoSchema;
export { marketSchema, publicOutletCodeSchema };

export type PublicDeliveryZoneDto = z.infer<typeof PublicDeliveryZoneDtoSchema>;
export type PublicOutletMetadataDto = z.infer<
  typeof PublicOutletMetadataDtoSchema
>;
export type PublicOutletStatusDto = z.infer<typeof PublicOutletStatusDtoSchema>;
export type PublicOutletLookupParams = z.infer<
  typeof publicOutletLookupParamsSchema
>;
