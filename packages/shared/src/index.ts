import { z } from "zod";

export const markets = ["UK", "IN"] as const;
export const appStages = ["development", "staging", "production"] as const;
export const paymentProviders = ["stripe", "razorpay"] as const;
export const taxModes = ["VAT", "GST"] as const;
export const addressCodeModes = ["postcode", "pincode"] as const;
export const orderStatuses = [
  "placed",
  "preparing",
  "ready",
  "completed",
] as const;

export type Market = (typeof markets)[number];
export type AppStage = (typeof appStages)[number];
export type PaymentProvider = (typeof paymentProviders)[number];
export type TaxMode = (typeof taxModes)[number];
export type AddressCodeMode = (typeof addressCodeModes)[number];
export type OrderStatus = (typeof orderStatuses)[number];

export const MarketSchema = z.enum(markets);
export const AppStageSchema = z.enum(appStages);
export const PaymentProviderSchema = z.enum(paymentProviders);
export const TaxModeSchema = z.enum(taxModes);
export const AddressCodeModeSchema = z.enum(addressCodeModes);
export const OrderStatusSchema = z.enum(orderStatuses);

export const marketDefaults = {
  UK: {
    currency: "GBP",
    taxMode: "VAT",
    paymentProvider: "stripe",
    addressCodeMode: "postcode",
    locale: "en-GB",
    timezone: "Europe/London",
  },
  IN: {
    currency: "INR",
    taxMode: "GST",
    paymentProvider: "razorpay",
    addressCodeMode: "pincode",
    locale: "en-IN",
    timezone: "Asia/Kolkata",
  },
} as const satisfies Record<
  Market,
  {
    currency: string;
    taxMode: TaxMode;
    paymentProvider: PaymentProvider;
    addressCodeMode: AddressCodeMode;
    locale: string;
    timezone: string;
  }
>;

export type ApiSuccess<T> = {
  data: T;
  meta?: Record<string, unknown>;
};

export type ApiError = {
  error: {
    code: string;
    message: string;
    details?: Array<Record<string, unknown>>;
  };
};

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.record(z.string(), z.unknown())).optional(),
  }),
});

export const healthStatusSchema = z.object({
  status: z.literal("ok"),
  app: z.string(),
  market: MarketSchema,
  stage: AppStageSchema,
  timestamp: z.string(),
});

export const authMembershipRoleSchema = z.enum([
  "super_admin",
  "outlet_admin",
  "delivery_staff",
  "kitchen_staff",
]);

export const authorizedOutletSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  city: z.string().nullable(),
});

export const protectedAccountDataSchema = z.object({
  message: z.string(),
  market: MarketSchema,
  user: z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.email(),
  }),
  memberships: z.array(
    z.object({
      id: z.uuid(),
      role: authMembershipRoleSchema,
      outletCode: z.string().nullable(),
      outletName: z.string().nullable(),
    }),
  ),
});

export const protectedAdminDataSchema = z.object({
  message: z.string(),
  market: MarketSchema,
  role: z.enum(["outlet_admin", "super_admin"]),
  user: z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.email(),
  }),
  accessibleOutlets: z.array(authorizedOutletSchema),
  permissions: z.array(z.string()),
});

export const protectedSuperAdminDataSchema = z.object({
  message: z.string(),
  market: MarketSchema,
  role: z.literal("super_admin"),
  user: z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.email(),
  }),
  accessibleOutlets: z.array(authorizedOutletSchema),
  controls: z.array(z.string()),
});

export const v0AdminLoginRequestSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(8),
});

export const v0KdsSessionRequestSchema = z.object({
  branchCode: z.string().min(3).max(32),
  pin: z.string().regex(/^\d{4}$/),
});

export const v0GuestOrderItemInputSchema = z.object({
  menuItemId: z.uuid(),
  quantity: z.int().min(1).max(20),
});

export const v0GuestOrderRequestSchema = z.object({
  branchCode: z.string().min(3).max(32),
  guestName: z.string().trim().min(2).max(80),
  guestPhone: z.string().trim().min(6).max(20),
  guestEmail: z.email().optional(),
  items: z.array(v0GuestOrderItemInputSchema).min(1).max(30),
});

export const v0AdminSetMenuItemAvailabilitySchema = z.object({
  isAvailable: z.boolean(),
});

export const v0AdminSetKitchenActiveSchema = z.object({
  isActive: z.boolean(),
});

export const v0AdminCreateMenuCategorySchema = z.object({
  kitchenId: z.uuid(),
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, {
      message: "Slug must use lowercase letters, numbers, and hyphens only.",
    }),
  sortOrder: z.int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const v0AdminUpdateMenuCategorySchema = v0AdminCreateMenuCategorySchema
  .omit({
    kitchenId: true,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one category field must be updated.",
  });

export const v0AdminCreateMenuItemSchema = z.object({
  kitchenId: z.uuid(),
  categoryId: z.uuid(),
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, {
      message: "Slug must use lowercase letters, numbers, and hyphens only.",
    }),
  description: z.string().trim().max(500).optional(),
  priceMinor: z.int().min(1).max(1_000_000),
  sortOrder: z.int().min(0).max(999).default(0),
  isAvailable: z.boolean().default(true),
});

export const v0AdminUpdateMenuItemSchema = v0AdminCreateMenuItemSchema
  .omit({
    kitchenId: true,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one menu item field must be updated.",
  });

export const v0AdminUpdateBranchPinSchema = z.object({
  pin: z.string().regex(/^\d{4}$/),
});

export const v0KdsUpdateOrderItemStatusSchema = z.object({
  status: OrderStatusSchema.refine((value) => value !== "placed", {
    message: "KDS can only move items to preparing, ready, or completed.",
  }),
  note: z.string().trim().max(240).optional(),
});

export type V0AdminLoginRequest = z.infer<typeof v0AdminLoginRequestSchema>;
export type V0GuestOrderRequest = z.infer<typeof v0GuestOrderRequestSchema>;
export type V0KdsSessionRequest = z.infer<typeof v0KdsSessionRequestSchema>;
export type ProtectedAccountData = z.infer<typeof protectedAccountDataSchema>;
export type ProtectedAdminData = z.infer<typeof protectedAdminDataSchema>;
export type ProtectedSuperAdminData = z.infer<
  typeof protectedSuperAdminDataSchema
>;

export const regionCookieName = "dk_region";
export const marketCookieName = "dk_market";

export function createApiSuccess<T>(
  data: T,
  meta?: Record<string, unknown>,
): ApiSuccess<T> {
  return meta ? { data, meta } : { data };
}

export function createApiError(
  code: string,
  message: string,
  details?: Array<Record<string, unknown>>,
): ApiError {
  return {
    error: {
      code,
      message,
      details,
    },
  };
}

export function normalizeMarketInput(value: string): Market | null {
  const normalized = value.trim().toUpperCase();
  return normalized === "UK" || normalized === "IN" ? normalized : null;
}
