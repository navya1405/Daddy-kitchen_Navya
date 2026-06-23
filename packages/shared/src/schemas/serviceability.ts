import { z } from "zod";

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? undefined : value))
    .optional();

export const PublicServiceabilityRequestSchema = z
  .object({
    latitude: z.number().gte(-90).lte(90).optional(),
    longitude: z.number().gte(-180).lte(180).optional(),
    postalCode: optionalTrimmedString(24),
    outletCode: optionalTrimmedString(64),
  })
  .superRefine((input, context) => {
    const hasLatitude = typeof input.latitude === "number";
    const hasLongitude = typeof input.longitude === "number";

    if (hasLatitude !== hasLongitude) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Both latitude and longitude are required when using coordinates.",
        path: [hasLatitude ? "longitude" : "latitude"],
      });
    }

    if (!hasLatitude && !hasLongitude && !input.postalCode) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Serviceability requires coordinates or a postal code.",
        path: ["postalCode"],
      });
    }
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
