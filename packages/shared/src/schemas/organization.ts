import { z } from "zod";

const marketSchema = z.enum(["UK", "IN"]);
const membershipRoleSchema = z.enum([
  "super_admin",
  "owner",
  "outlet_admin",
  "restaurant_manager",
  "kitchen_manager",
  "delivery_staff",
  "kitchen_staff",
  "reports_viewer",
]);

const optionalNullableTrimmedString = (max: number) =>
  z.string().trim().max(max).nullable().optional();

const optionalNullableNumber = z.number().finite().nullable().optional();

export const AdminCreateOutletSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(/^[A-Z0-9-]+$/, {
      message: "Code must use uppercase letters, numbers, and hyphens only.",
    }),
  name: z.string().trim().min(2).max(80),
  city: optionalNullableTrimmedString(80),
  address: optionalNullableTrimmedString(255),
  postalCode: optionalNullableTrimmedString(32),
  phone: optionalNullableTrimmedString(32),
  email: z.string().trim().email().nullable().optional(),
  timezone: optionalNullableTrimmedString(80),
  latitude: optionalNullableNumber,
  longitude: optionalNullableNumber,
  defaultDeliveryRadiusKm: z.number().finite().min(0).nullable().optional(),
  operatingHours: z.unknown().nullable().optional(),
  isActive: z.boolean(),
});

export const AdminUpdateOutletSchema = AdminCreateOutletSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: "At least one outlet field must be updated.",
  },
);

export const AdminGrantOutletAccessSchema = z.object({
  userId: z.string().uuid(),
  role: z.literal("outlet_admin"),
});

export const adminCreateOutletSchema = AdminCreateOutletSchema;
export const adminUpdateOutletSchema = AdminUpdateOutletSchema;
export const adminGrantOutletAccessSchema = AdminGrantOutletAccessSchema;

export type AdminCreateOutletInput = z.infer<typeof AdminCreateOutletSchema>;
export type AdminUpdateOutletInput = z.infer<typeof AdminUpdateOutletSchema>;
export type AdminGrantOutletAccessInput = z.infer<
  typeof AdminGrantOutletAccessSchema
>;

export const OutletDtoSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  market: marketSchema,
  city: z.string().nullable(),
  address: z.string().nullable(),
  postalCode: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().email().nullable(),
  timezone: z.string().nullable(),
  latitude: z.number().finite().nullable(),
  longitude: z.number().finite().nullable(),
  defaultDeliveryRadiusKm: z.number().finite().nullable(),
  operatingHours: z.unknown().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const BasicUserDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
});

export const OutletMembershipDtoSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  outletId: z.string().uuid().nullable(),
  role: membershipRoleSchema,
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const outletDtoSchema = OutletDtoSchema;
export const basicUserDtoSchema = BasicUserDtoSchema;
export const outletMembershipDtoSchema = OutletMembershipDtoSchema;

export type OutletDto = z.infer<typeof OutletDtoSchema>;
export type BasicUserDto = z.infer<typeof BasicUserDtoSchema>;
export type OutletMembershipDto = z.infer<typeof OutletMembershipDtoSchema>;
