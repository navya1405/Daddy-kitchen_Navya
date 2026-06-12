import { z } from "zod";

export const PublicServiceabilityRequestSchema = z.object({
  latitude: z.number().gte(-90).lte(90),
  longitude: z.number().gte(-180).lte(180),
});

export const PublicServiceabilityOutletDtoSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
});

export const PublicServiceabilityZoneDtoSchema = z.object({
  id: z.uuid(),
  type: z.enum(["postal_code", "radius", "polygon"]),
  feeMinor: z.number().int().nonnegative(),
  minimumOrderMinor: z.number().int().nonnegative(),
  estimatedMinutes: z.number().int().nullable(),
});

export const PublicServiceabilityResultDtoSchema = z.object({
  serviceable: z.boolean(),
  reason: z.string().nullable().optional(),
  outlet: PublicServiceabilityOutletDtoSchema.nullable().optional(),
  zone: PublicServiceabilityZoneDtoSchema.nullable().optional(),
});

export const publicServiceabilityRequestSchema =
  PublicServiceabilityRequestSchema;
export const publicServiceabilityOutletDtoSchema =
  PublicServiceabilityOutletDtoSchema;
export const publicServiceabilityZoneDtoSchema =
  PublicServiceabilityZoneDtoSchema;
export const publicServiceabilityResultDtoSchema =
  PublicServiceabilityResultDtoSchema;

export type PublicServiceabilityRequest = z.infer<
  typeof PublicServiceabilityRequestSchema
>;
export type PublicServiceabilityOutletDto = z.infer<
  typeof PublicServiceabilityOutletDtoSchema
>;
export type PublicServiceabilityZoneDto = z.infer<
  typeof PublicServiceabilityZoneDtoSchema
>;
export type PublicServiceabilityResultDto = z.infer<
  typeof PublicServiceabilityResultDtoSchema
>;
