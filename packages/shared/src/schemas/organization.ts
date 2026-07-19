import { z } from "zod";

const marketSchema = z.enum(["UK", "IN"]);
const membershipRoleSchema = z.enum([
  "super_admin",
  "owner",
  "outlet_admin",
  "kitchen_staff",
  "counter_staff",
  "delivery_staff",
  "reports_viewer",
]);
export const AdminStaffRoleSchema = z.enum([
  "kitchen_staff",
  "counter_staff",
  "delivery_staff",
]);

const optionalNullableTrimmedString = (max: number) =>
  z.string().trim().max(max).nullable().optional();

const optionalNullableNumber = z.number().finite().nullable().optional();

export const IanaTimezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: value }).format();
      return true;
    } catch {
      return false;
    }
  }, "Timezone must be a valid IANA timezone.");

export const OutletOperatingHoursIntervalSchema = z
  .string()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/,
    "Intervals must use HH:mm-HH:mm.",
  )
  .refine(
    (value) => value.slice(0, 5) !== value.slice(6),
    "Interval start and end must differ.",
  );

export const OutletOperatingHoursSchema = z.object({
  monday: z.array(OutletOperatingHoursIntervalSchema),
  tuesday: z.array(OutletOperatingHoursIntervalSchema),
  wednesday: z.array(OutletOperatingHoursIntervalSchema),
  thursday: z.array(OutletOperatingHoursIntervalSchema),
  friday: z.array(OutletOperatingHoursIntervalSchema),
  saturday: z.array(OutletOperatingHoursIntervalSchema),
  sunday: z.array(OutletOperatingHoursIntervalSchema),
});
export const OutletOrderingOverrideSchema = z.enum(["open", "closed"]);
export const EffectiveOutletAvailabilityDtoSchema = z.object({
  open: z.boolean(),
  instantOrderingOpen: z.boolean(),
  preorderOrderingOpen: z.boolean(),
  reason: z.enum([
    "open",
    "scheduled_closed",
    "manual_closed",
    "inactive",
    "no_schedule",
  ]),
  source: z.enum(["schedule", "manual_override"]),
  nextOpenAt: z.string().datetime().nullable(),
  nextTransitionAt: z.string().datetime().nullable(),
  timezone: z.string(),
});
export const AdminOutletAvailabilityDtoSchema = z.object({
  operatingHours: OutletOperatingHoursSchema.nullable(),
  timezone: z.string(),
  orderingOverride: OutletOrderingOverrideSchema.nullable(),
  orderingOverrideUntil: z.string().datetime().nullable(),
  orderingOverrideReason: z.string().nullable(),
  effective: EffectiveOutletAvailabilityDtoSchema,
});
export const AdminUpdateOutletAvailabilitySchema = z
  .object({
    operatingHours: OutletOperatingHoursSchema.nullable().optional(),
    timezone: IanaTimezoneSchema.optional(),
    orderingOverride: OutletOrderingOverrideSchema.nullable().optional(),
    orderingOverrideUntil: z
      .string()
      .datetime({ offset: true })
      .nullable()
      .optional(),
    orderingOverrideReason: z.string().trim().max(500).nullable().optional(),
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required.",
  );

export const OutletPaymentMethodSettingsSchema = z.object({
  enabled: z.boolean(),
  guestsEnabled: z.boolean(),
});

export const OutletPaymentSettingsSchema = z.object({
  online: OutletPaymentMethodSettingsSchema,
  cod: OutletPaymentMethodSettingsSchema,
  payAtPickup: OutletPaymentMethodSettingsSchema,
});

export const AdminUpdateOutletPaymentSettingsSchema =
  OutletPaymentSettingsSchema;

const PartialOutletPaymentMethodSettingsSchema =
  OutletPaymentMethodSettingsSchema.partial();

export const defaultOutletPaymentSettings = {
  online: { enabled: true, guestsEnabled: true },
  cod: { enabled: false, guestsEnabled: false },
  payAtPickup: { enabled: false, guestsEnabled: false },
} as const satisfies OutletPaymentSettings;

function normalizePaymentMethodSettings(
  defaults: OutletPaymentMethodSettings,
  value: unknown,
): OutletPaymentMethodSettings {
  const parsed = PartialOutletPaymentMethodSettingsSchema.safeParse(value);
  const merged = parsed.success ? { ...defaults, ...parsed.data } : defaults;

  return {
    enabled: merged.enabled,
    guestsEnabled: merged.enabled && merged.guestsEnabled,
  };
}

export function normalizeOutletPaymentSettings(
  value: unknown,
): OutletPaymentSettings {
  const input = value && typeof value === "object" ? value : {};

  return {
    online: normalizePaymentMethodSettings(
      defaultOutletPaymentSettings.online,
      "online" in input ? input.online : undefined,
    ),
    cod: normalizePaymentMethodSettings(
      defaultOutletPaymentSettings.cod,
      "cod" in input ? input.cod : undefined,
    ),
    payAtPickup: normalizePaymentMethodSettings(
      defaultOutletPaymentSettings.payAtPickup,
      "payAtPickup" in input ? input.payAtPickup : undefined,
    ),
  };
}

export type OutletPaymentMethodKey = "online" | "cod" | "pay_at_pickup";

/**
 * Single source of truth for whether a payment method may be used for a given
 * checkout context. Shared so the API enforces and the checkout UI shows the
 * exact same rules. Assumes `settings` is normalized (see
 * {@link normalizeOutletPaymentSettings}), but re-checks `enabled` before
 * `guestsEnabled` so a stored guest-enabled-but-method-disabled combo is safe.
 */
export function isOutletPaymentMethodAllowed(input: {
  settings: OutletPaymentSettings;
  method: OutletPaymentMethodKey;
  fulfillmentType: "delivery" | "pickup" | "walk_in";
  isGuest: boolean;
}): boolean {
  if (
    input.fulfillmentType === "delivery" &&
    input.method === "pay_at_pickup"
  ) {
    return false;
  }

  if (input.fulfillmentType === "pickup" && input.method === "cod") {
    return false;
  }

  const methodSettings =
    input.method === "pay_at_pickup"
      ? input.settings.payAtPickup
      : input.settings[input.method];

  if (!methodSettings.enabled) {
    return false;
  }

  return !input.isGuest || methodSettings.guestsEnabled;
}

export const AdminDeliveryZoneTypeSchema = z.enum([
  "postal_code",
  "radius",
  "polygon",
]);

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
  timezone: IanaTimezoneSchema.nullable().optional(),
  latitude: optionalNullableNumber,
  longitude: optionalNullableNumber,
  defaultDeliveryRadiusKm: z.number().finite().min(0).nullable().optional(),
  operatingHours: OutletOperatingHoursSchema.nullable().optional(),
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
export const outletPaymentMethodSettingsSchema =
  OutletPaymentMethodSettingsSchema;
export const outletPaymentSettingsSchema = OutletPaymentSettingsSchema;
export const adminUpdateOutletPaymentSettingsSchema =
  AdminUpdateOutletPaymentSettingsSchema;

export type AdminCreateOutletInput = z.infer<typeof AdminCreateOutletSchema>;
export type AdminUpdateOutletInput = z.infer<typeof AdminUpdateOutletSchema>;
export type AdminGrantOutletAccessInput = z.infer<
  typeof AdminGrantOutletAccessSchema
>;
export type OutletPaymentMethodSettings = z.infer<
  typeof OutletPaymentMethodSettingsSchema
>;
export type OutletPaymentSettings = z.infer<typeof OutletPaymentSettingsSchema>;
export type AdminUpdateOutletPaymentSettingsInput = z.infer<
  typeof AdminUpdateOutletPaymentSettingsSchema
>;
export type OutletOperatingHours = z.infer<typeof OutletOperatingHoursSchema>;
export type OutletOrderingOverride = z.infer<
  typeof OutletOrderingOverrideSchema
>;
export type EffectiveOutletAvailabilityDto = z.infer<
  typeof EffectiveOutletAvailabilityDtoSchema
>;
export type AdminOutletAvailabilityDto = z.infer<
  typeof AdminOutletAvailabilityDtoSchema
>;
export type AdminUpdateOutletAvailabilityInput = z.infer<
  typeof AdminUpdateOutletAvailabilitySchema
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
  operatingHours: OutletOperatingHoursSchema.nullable(),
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

export const AdminStaffUserDtoSchema = BasicUserDtoSchema.extend({
  memberships: z.array(
    z.object({
      id: z.string().uuid(),
      outletId: z.string().uuid().nullable(),
      outletCode: z.string().nullable(),
      outletName: z.string().nullable(),
      role: membershipRoleSchema,
      isActive: z.boolean(),
    }),
  ),
});

export const AdminStaffRoleAssignmentDtoSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  userName: z.string(),
  userEmail: z.string().email(),
  outletId: z.string().uuid(),
  outletCode: z.string(),
  outletName: z.string(),
  role: AdminStaffRoleSchema,
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminCreateStaffRoleAssignmentSchema = z.object({
  userId: z.string().uuid(),
  outletId: z.string().uuid().optional(),
  role: AdminStaffRoleSchema,
});

export const AdminUpdateStaffRoleAssignmentSchema = z
  .object({
    role: AdminStaffRoleSchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one staff role field must be updated.",
  });

const adminDeliveryZoneBaseSchema = z.object({
  type: AdminDeliveryZoneTypeSchema,
  code: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  radiusKm: z.number().finite().positive().nullable().optional(),
  feeMinor: z.number().int().nonnegative(),
  minimumOrderMinor: z.number().int().nonnegative(),
  estimatedMinutes: z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean(),
});

function validateDeliveryZoneInput(
  input: z.infer<typeof adminDeliveryZoneBaseSchema>,
  context: z.RefinementCtx,
) {
  if (input.type === "radius" && typeof input.radiusKm !== "number") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Radius zones require radiusKm.",
      path: ["radiusKm"],
    });
  }

  if (input.type !== "radius" && typeof input.radiusKm === "number") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "radiusKm is only valid for radius zones.",
      path: ["radiusKm"],
    });
  }
}

export const AdminCreateDeliveryZoneSchema =
  adminDeliveryZoneBaseSchema.superRefine(validateDeliveryZoneInput);

export const AdminUpdateDeliveryZoneSchema = adminDeliveryZoneBaseSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one delivery-zone field must be updated.",
  });

export const AdminBulkCreatePostalDeliveryZonesSchema = z.object({
  postalCodes: z.array(z.string().trim().min(1).max(64)).min(1).max(500),
  feeMinor: z.number().int().nonnegative(),
  minimumOrderMinor: z.number().int().nonnegative(),
  estimatedMinutes: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const outletDtoSchema = OutletDtoSchema;
export const basicUserDtoSchema = BasicUserDtoSchema;
export const outletMembershipDtoSchema = OutletMembershipDtoSchema;
export const adminStaffRoleSchema = AdminStaffRoleSchema;
export const adminStaffUserDtoSchema = AdminStaffUserDtoSchema;
export const adminStaffRoleAssignmentDtoSchema =
  AdminStaffRoleAssignmentDtoSchema;
export const adminCreateStaffRoleAssignmentSchema =
  AdminCreateStaffRoleAssignmentSchema;
export const adminUpdateStaffRoleAssignmentSchema =
  AdminUpdateStaffRoleAssignmentSchema;
export const adminDeliveryZoneTypeSchema = AdminDeliveryZoneTypeSchema;
export const adminCreateDeliveryZoneSchema = AdminCreateDeliveryZoneSchema;
export const adminUpdateDeliveryZoneSchema = AdminUpdateDeliveryZoneSchema;
export const adminBulkCreatePostalDeliveryZonesSchema =
  AdminBulkCreatePostalDeliveryZonesSchema;

export const AdminDeliveryZoneDtoSchema = z.object({
  id: z.string().uuid(),
  outletId: z.string().uuid(),
  outletCode: z.string(),
  outletName: z.string(),
  market: marketSchema,
  type: AdminDeliveryZoneTypeSchema,
  code: z.string(),
  name: z.string(),
  radiusKm: z.number().finite().nullable(),
  feeMinor: z.number().int().nonnegative(),
  minimumOrderMinor: z.number().int().nonnegative(),
  estimatedMinutes: z.number().int().nullable(),
  sortOrder: z.number().int(),
  isDefault: z.boolean(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminBulkCreatePostalDeliveryZonesDtoSchema = z.object({
  zones: z.array(AdminDeliveryZoneDtoSchema),
  skippedCodes: z.array(z.string()),
});

export const adminDeliveryZoneDtoSchema = AdminDeliveryZoneDtoSchema;
export const adminBulkCreatePostalDeliveryZonesDtoSchema =
  AdminBulkCreatePostalDeliveryZonesDtoSchema;

export type OutletDto = z.infer<typeof OutletDtoSchema>;
export type BasicUserDto = z.infer<typeof BasicUserDtoSchema>;
export type OutletMembershipDto = z.infer<typeof OutletMembershipDtoSchema>;
export type AdminStaffRole = z.infer<typeof AdminStaffRoleSchema>;
export type AdminStaffUserDto = z.infer<typeof AdminStaffUserDtoSchema>;
export type AdminStaffRoleAssignmentDto = z.infer<
  typeof AdminStaffRoleAssignmentDtoSchema
>;
export type AdminCreateStaffRoleAssignmentInput = z.infer<
  typeof AdminCreateStaffRoleAssignmentSchema
>;
export type AdminUpdateStaffRoleAssignmentInput = z.infer<
  typeof AdminUpdateStaffRoleAssignmentSchema
>;
export type AdminDeliveryZoneType = z.infer<typeof AdminDeliveryZoneTypeSchema>;
export type AdminCreateDeliveryZoneInput = z.infer<
  typeof AdminCreateDeliveryZoneSchema
>;
export type AdminUpdateDeliveryZoneInput = z.infer<
  typeof AdminUpdateDeliveryZoneSchema
>;
export type AdminBulkCreatePostalDeliveryZonesInput = z.infer<
  typeof AdminBulkCreatePostalDeliveryZonesSchema
>;
export type AdminDeliveryZoneDto = z.infer<typeof AdminDeliveryZoneDtoSchema>;
export type AdminBulkCreatePostalDeliveryZonesDto = z.infer<
  typeof AdminBulkCreatePostalDeliveryZonesDtoSchema
>;
