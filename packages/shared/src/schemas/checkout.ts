import { z } from "zod";

import {
  PublicCartValidateItemSchema,
  PublicCartValidationDtoSchema,
  publicFulfillmentTypeSchema,
  publicOrderTimingSchema,
  publicPreOrderModeSchema,
} from "./catalog";
import { OrderRefundSummaryDtoSchema } from "./payment";
import { PublicServiceabilityResultDtoSchema } from "./serviceability";

const checkoutFulfillmentDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected date in YYYY-MM-DD format.");

// Maximum order total (in minor currency units) allowed per order, keyed by
// market. This is an anti-abuse ceiling — not a business/zone setting — so it
// lives as an application constant. Values are currency-specific: £500 for the
// UK and ~₹50,000 for IN. The check is applied to the order total on the
// backend quote and enforced again at order creation.
export const MAX_ORDER_TOTAL_MINOR: Record<"UK" | "IN", number> = {
  UK: 50_000,
  IN: 5_000_000,
};

export function maxOrderTotalMinorForMarket(market: string): number {
  return MAX_ORDER_TOTAL_MINOR[market as "UK" | "IN"] ?? MAX_ORDER_TOTAL_MINOR.UK;
}

// Phone numbers may be entered with common separators (spaces, hyphens,
// parentheses, dots) and an optional leading "+". Once those are stripped we
// require 7–15 digits, which covers UK and IN formats while rejecting letters
// and clearly incomplete numbers. Shared so the web form and the API agree.
export const PHONE_NUMBER_REGEX = /^\+?\d{7,15}$/;

export function isValidPhoneNumber(value: string): boolean {
  return PHONE_NUMBER_REGEX.test(value.replace(/[\s().-]/g, ""));
}

const deliveryAddressSchema = z.object({
  line1: z.string().trim().min(3).max(160),
  line2: z
    .string()
    .trim()
    .max(160)
    .nullable()
    .optional()
    .transform((value) => (value === "" ? null : value)),
  city: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(2).max(24),
  instructions: z
    .string()
    .trim()
    .max(250)
    .nullable()
    .optional()
    .transform((value) => (value === "" ? null : value)),
});

const quoteDeliveryAddressSchema = z.object({
  line1: z.string().trim().max(160).optional(),
  line2: z
    .string()
    .trim()
    .max(160)
    .nullable()
    .optional()
    .transform((value) => (value === "" ? null : value)),
  city: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().max(24).optional(),
  instructions: z
    .string()
    .trim()
    .max(250)
    .nullable()
    .optional()
    .transform((value) => (value === "" ? null : value)),
});

const customerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .max(32)
    .refine(isValidPhoneNumber, { message: "Enter a valid phone number." }),
  email: z.string().trim().email().max(160),
});

const quoteCustomerSchema = z.object({
  name: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(32).optional(),
  email: z.string().trim().max(160).optional(),
});

const checkoutRequestBaseSchema = z.object({
  outletCode: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(/^[A-Za-z0-9-]+$/, {
      message: "Outlet code must use letters, numbers, and hyphens only.",
    }),
  orderTiming: publicOrderTimingSchema.default("instant"),
  fulfillmentType: publicFulfillmentTypeSchema.extract(["delivery", "pickup"]),
  items: z.array(PublicCartValidateItemSchema).min(1).max(100),
  preOrderSlotId: z.string().uuid().optional(),
  preOrderSlotItemId: z.string().uuid().optional(),
  preOrderMode: publicPreOrderModeSchema.optional(),
  fulfillmentDate: checkoutFulfillmentDateSchema.optional(),
  latitude: z.number().gte(-90).lte(90).optional(),
  longitude: z.number().gte(-180).lte(180).optional(),
  savedAddressId: z.uuid().optional(),
  donationMinor: z.number().int().nonnegative().optional(),
  couponCode: z.string().trim().max(64).optional(),
  giftCardCode: z.string().trim().max(64).optional(),
  giftCardCodes: z.array(z.string().trim().max(64)).max(10).optional(),
});

type PreOrderCheckoutFields = Pick<
  z.infer<typeof checkoutRequestBaseSchema>,
  | "orderTiming"
  | "items"
  | "preOrderSlotId"
  | "preOrderSlotItemId"
  | "preOrderMode"
  | "fulfillmentDate"
>;

function addPreOrderCheckoutIssues(
  input: PreOrderCheckoutFields,
  context: z.RefinementCtx,
) {
  if (input.orderTiming === "pre_order") {
    const hasSlotReference =
      Boolean(input.preOrderSlotId) ||
      Boolean(input.preOrderSlotItemId) ||
      input.items.some((item) => Boolean(item.preOrderSlotItemId));

    if (!hasSlotReference) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "preOrderSlotId or preOrderSlotItemId is required for pre-order checkout.",
        path: ["preOrderSlotId"],
      });
    }

    if (!input.preOrderMode) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "preOrderMode is required for pre-order checkout.",
        path: ["preOrderMode"],
      });
    }

    if (!input.fulfillmentDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "fulfillmentDate is required for pre-order checkout.",
        path: ["fulfillmentDate"],
      });
    }
  } else if (
    input.preOrderSlotId ||
    input.preOrderSlotItemId ||
    input.preOrderMode ||
    input.fulfillmentDate
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Pre-order checkout fields require orderTiming to be pre_order.",
      path: ["orderTiming"],
    });
  }
}

export const PublicCheckoutQuoteRequestSchema = checkoutRequestBaseSchema
  .extend({
    customer: quoteCustomerSchema.optional(),
    deliveryAddress: quoteDeliveryAddressSchema.optional(),
  })
  .superRefine((input, context) => {
    addPreOrderCheckoutIssues(input, context);

    if (input.fulfillmentType === "pickup" && input.savedAddressId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Saved addresses can only be used for delivery checkout.",
        path: ["savedAddressId"],
      });
    }

    if (
      (typeof input.latitude === "number" &&
        typeof input.longitude !== "number") ||
      (typeof input.longitude === "number" &&
        typeof input.latitude !== "number")
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Both latitude and longitude are required when using coordinates.",
        path: ["latitude"],
      });
    }
  });

export const PublicCheckoutTotalsDtoSchema = z.object({
  subtotalMinor: z.number().int().nonnegative(),
  deliveryFeeMinor: z.number().int().nonnegative(),
  taxMinor: z.number().int().nonnegative(),
  feeMinor: z.number().int().nonnegative(),
  discountMinor: z.number().int().nonnegative(),
  giftCardMinor: z.number().int().nonnegative(),
  donationMinor: z.number().int().nonnegative(),
  totalMinor: z.number().int().nonnegative(),
  balanceDueMinor: z.number().int().nonnegative(),
  minimumOrderMinor: z.number().int().nonnegative(),
  minimumOrderMet: z.boolean(),
  // Anti-abuse order-value ceiling. `maximumOrderMet` is true when the order
  // total is at or below `maximumOrderMinor`; when false the order is blocked.
  maximumOrderMinor: z.number().int().nonnegative(),
  maximumOrderMet: z.boolean(),
});

export const PublicCheckoutAdjustmentDtoSchema = z.object({
  kind: z.enum(["tax", "fee", "donation", "discount"]),
  code: z.string(),
  name: z.string(),
  amountMinor: z.number().int().nonnegative(),
  rateBps: z.number().int().nonnegative().nullable().optional(),
  taxableAmountMinor: z.number().int().nonnegative().nullable().optional(),
});

export const PublicCheckoutDonationOptionDtoSchema = z.object({
  code: z.string(),
  name: z.string(),
  currencyCode: z.string(),
  defaultAmountMinor: z.number().int().nonnegative(),
  allowedAmountsMinor: z.array(z.number().int().nonnegative()).min(1),
});

export const PublicCheckoutPreOrderDtoSchema = z.object({
  slotId: z.string().uuid(),
  slotCode: z.string(),
  slotName: z.string(),
  slotTime: z.string().nullable(),
  fulfillmentDate: checkoutFulfillmentDateSchema,
  mode: publicPreOrderModeSchema,
  payNowMinor: z.number().int().nonnegative(),
  paidMinor: z.number().int().nonnegative(),
  balanceDueMinor: z.number().int().nonnegative(),
  cancellationWindowHours: z.number().int().nonnegative().nullable(),
  cancellationLabel: z.string().nullable(),
});

export const PublicOrderPreOrderSummaryDtoSchema = z.object({
  fulfillmentDate: z.string(),
  slotTime: z.string().nullable(),
  mode: publicPreOrderModeSchema,
  depositPaidMinor: z.number().int().nonnegative(),
  balanceDueMinor: z.number().int().nonnegative(),
  cancellationWindowHours: z.number().int().nonnegative().nullable(),
  cancellationCutoffAt: z.string().datetime().nullable(),
});

export const PublicCheckoutQuoteDtoSchema = z.object({
  outlet: PublicCartValidationDtoSchema.shape.outlet,
  currencyCode: z.string(),
  fulfillmentType: publicFulfillmentTypeSchema.extract(["delivery", "pickup"]),
  cart: PublicCartValidationDtoSchema,
  serviceability: PublicServiceabilityResultDtoSchema.nullable(),
  totals: PublicCheckoutTotalsDtoSchema,
  preOrder: PublicCheckoutPreOrderDtoSchema.nullable(),
  adjustments: z.array(PublicCheckoutAdjustmentDtoSchema),
  donationOption: PublicCheckoutDonationOptionDtoSchema.nullable(),
  warnings: z.array(z.string()),
  canPlaceOrder: z.boolean(),
});

export const publicOrderPaymentMethodSchema = z.enum([
  "cod",
  "pay_at_pickup",
  "online",
]);
export const publicCustomerOrderStatusSchema = z.enum([
  "placed",
  "confirmed",
  "amended",
  "preparing",
  "ready",
  "dispatched",
  "delivered",
  "collected",
  "completed",
  "cancelled",
  "refunded",
]);

export const PublicOrderCreateRequestSchema = checkoutRequestBaseSchema
  .extend({
    customer: customerSchema,
    deliveryAddress: deliveryAddressSchema.optional(),
    paymentMethod: publicOrderPaymentMethodSchema,
    customerNote: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional()
      .transform((value) => (value === "" ? null : value)),
  })
  .superRefine((input, context) => {
    addPreOrderCheckoutIssues(input, context);

    if (input.fulfillmentType === "delivery") {
      const hasCoordinates =
        typeof input.latitude === "number" &&
        typeof input.longitude === "number";

      if (!input.deliveryAddress && !hasCoordinates && !input.savedAddressId) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Delivery requires an address, saved address, or coordinates.",
          path: ["deliveryAddress"],
        });
      }
    }

    if (input.fulfillmentType === "pickup" && input.savedAddressId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Saved addresses can only be used for delivery checkout.",
        path: ["savedAddressId"],
      });
    }

    if (
      (typeof input.latitude === "number" &&
        typeof input.longitude !== "number") ||
      (typeof input.longitude === "number" &&
        typeof input.latitude !== "number")
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Both latitude and longitude are required when using coordinates.",
        path: ["latitude"],
      });
    }

    if (
      input.fulfillmentType === "delivery" &&
      !["cod", "online"].includes(input.paymentMethod)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Delivery orders must use cash on delivery or online payment.",
        path: ["paymentMethod"],
      });
    }

    if (
      input.fulfillmentType === "pickup" &&
      !["pay_at_pickup", "online"].includes(input.paymentMethod)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pickup orders must use pay at pickup or online payment.",
        path: ["paymentMethod"],
      });
    }
  });

export const PublicOrderPaymentSummaryDtoSchema = z.object({
  method: publicOrderPaymentMethodSchema,
  status: z.literal("pending"),
  amountMinor: z.number().int().nonnegative(),
  paidMinor: z.number().int().nonnegative(),
  balanceDueMinor: z.number().int().nonnegative(),
  // Raw instrument the gateway reported (e.g. "card", "upi"). Null for cash
  // methods or before an online payment settles. Surfaced verbatim.
  instrument: z.string().nullable(),
  // Portion of the order settled with a gift card, if any.
  giftCardMinor: z.number().int().nonnegative(),
});

export const PublicOrderCreateDtoSchema = z.object({
  publicId: z.string(),
  status: z.literal("placed"),
  currencyCode: z.string(),
  fulfillmentType: publicFulfillmentTypeSchema.extract(["delivery", "pickup"]),
  totals: PublicCheckoutTotalsDtoSchema,
  payment: PublicOrderPaymentSummaryDtoSchema,
  trackingUrl: z.string(),
});

export const PublicOnlineOrderPaymentIntentRequestSchema = z.object({
  order: PublicOrderCreateRequestSchema,
});

export const PublicGuestTrackedOrderSummaryDtoSchema = z.object({
  publicId: z.string(),
  status: publicCustomerOrderStatusSchema,
  fulfillmentType: publicFulfillmentTypeSchema.extract(["delivery", "pickup"]),
  outlet: z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
    city: z.string().nullable(),
  }),
  itemCount: z.number().int().nonnegative(),
  currencyCode: z.string(),
  totalMinor: z.number().int().nonnegative(),
  paidMinor: z.number().int().nonnegative(),
  balanceDueMinor: z.number().int().nonnegative(),
  placedAt: z.string().datetime(),
  trackingUrl: z.string(),
  prepEtaMinutes: z.number().int().positive().nullable(),
  preOrder: PublicOrderPreOrderSummaryDtoSchema.nullable(),
});

export const PublicGuestTrackedOrderListDtoSchema = z.object({
  orders: z.array(PublicGuestTrackedOrderSummaryDtoSchema),
});

export const PublicOrderDetailItemDtoSchema = z.object({
  id: z.string(),
  menuItemId: z.string().nullable(),
  itemName: z.string(),
  brandId: z.string(),
  brandName: z.string(),
  categoryName: z.string().nullable(),
  quantity: z.number().int().positive(),
  unitPriceMinor: z.number().int().nonnegative(),
  lineTotalMinor: z.number().int().nonnegative(),
  note: z.string().nullable(),
  kitchen: z
    .object({
      id: z.string(),
      name: z.string(),
    })
    .nullable(),
});

export const PublicOrderTimelineEventDtoSchema = z.object({
  id: z.string(),
  status: publicCustomerOrderStatusSchema,
  note: z.string().nullable(),
  createdAt: z.string().datetime(),
});

export const PublicOrderDetailDtoSchema = z.object({
  publicId: z.string(),
  status: publicCustomerOrderStatusSchema,
  currencyCode: z.string(),
  fulfillmentType: publicFulfillmentTypeSchema.extract(["delivery", "pickup"]),
  customer: z.object({
    name: z.string(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    note: z.string().nullable(),
  }),
  outlet: z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
    city: z.string().nullable(),
  }),
  deliveryAddress: z
    .object({
      line1: z.string().nullable(),
      line2: z.string().nullable(),
      city: z.string().nullable(),
      postalCode: z.string().nullable(),
      instructions: z.string().nullable(),
    })
    .nullable(),
  totals: z.object({
    subtotalMinor: z.number().int().nonnegative(),
    deliveryFeeMinor: z.number().int().nonnegative(),
    taxMinor: z.number().int().nonnegative(),
    discountMinor: z.number().int().nonnegative(),
    giftCardMinor: z.number().int().nonnegative(),
    feeMinor: z.number().int().nonnegative(),
    donationMinor: z.number().int().nonnegative(),
    totalMinor: z.number().int().nonnegative(),
    paidMinor: z.number().int().nonnegative(),
    balanceDueMinor: z.number().int().nonnegative(),
  }),
  payment: PublicOrderPaymentSummaryDtoSchema.nullable(),
  refunds: OrderRefundSummaryDtoSchema,
  cancellationReason: z.string().nullable(),
  prepEtaMinutes: z.number().int().positive().nullable(),
  deliveryEtaMinutes: z.number().int().positive().nullable(),
  adjustments: z.array(PublicCheckoutAdjustmentDtoSchema),
  items: z.array(PublicOrderDetailItemDtoSchema),
  placedAt: z.string().datetime(),
  preOrder: PublicOrderPreOrderSummaryDtoSchema.nullable(),
});

export const PublicOrderTimelineDtoSchema = z.object({
  publicId: z.string(),
  events: z.array(PublicOrderTimelineEventDtoSchema),
});

export const PublicOrderCancelRequestSchema = z.object({
  reason: z.string().trim().min(1).max(500).optional(),
});

export const PublicOrderCancelDtoSchema = z.object({
  publicId: z.string(),
  status: z.literal("cancelled"),
  cancelledAt: z.string().datetime(),
  refundEligibleMinor: z.number().int().nonnegative(),
  refundStatus: z.enum(["none", "pending", "non_refundable"]),
  message: z.string(),
});

export type PublicCheckoutQuoteRequest = z.infer<
  typeof PublicCheckoutQuoteRequestSchema
>;
export type PublicCheckoutTotalsDto = z.infer<
  typeof PublicCheckoutTotalsDtoSchema
>;
export type PublicCheckoutAdjustmentDto = z.infer<
  typeof PublicCheckoutAdjustmentDtoSchema
>;
export type PublicCheckoutDonationOptionDto = z.infer<
  typeof PublicCheckoutDonationOptionDtoSchema
>;
export type PublicCheckoutPreOrderDto = z.infer<
  typeof PublicCheckoutPreOrderDtoSchema
>;
export type PublicOrderPreOrderSummaryDto = z.infer<
  typeof PublicOrderPreOrderSummaryDtoSchema
>;
export type PublicCheckoutQuoteDto = z.infer<
  typeof PublicCheckoutQuoteDtoSchema
>;
export type PublicOrderPaymentMethod = z.infer<
  typeof publicOrderPaymentMethodSchema
>;
export type PublicCustomerOrderStatus = z.infer<
  typeof publicCustomerOrderStatusSchema
>;
export type PublicOrderCreateRequest = z.infer<
  typeof PublicOrderCreateRequestSchema
>;
export type PublicOnlineOrderPaymentIntentRequest = z.infer<
  typeof PublicOnlineOrderPaymentIntentRequestSchema
>;
export type PublicOrderPaymentSummaryDto = z.infer<
  typeof PublicOrderPaymentSummaryDtoSchema
>;
export type PublicOrderCreateDto = z.infer<typeof PublicOrderCreateDtoSchema>;
export type PublicGuestTrackedOrderSummaryDto = z.infer<
  typeof PublicGuestTrackedOrderSummaryDtoSchema
>;
export type PublicGuestTrackedOrderListDto = z.infer<
  typeof PublicGuestTrackedOrderListDtoSchema
>;
export type PublicOrderDetailItemDto = z.infer<
  typeof PublicOrderDetailItemDtoSchema
>;
export type PublicOrderTimelineEventDto = z.infer<
  typeof PublicOrderTimelineEventDtoSchema
>;
export type PublicOrderDetailDto = z.infer<typeof PublicOrderDetailDtoSchema>;
export type PublicOrderTimelineDto = z.infer<
  typeof PublicOrderTimelineDtoSchema
>;
export type PublicOrderCancelRequest = z.infer<
  typeof PublicOrderCancelRequestSchema
>;
export type PublicOrderCancelDto = z.infer<typeof PublicOrderCancelDtoSchema>;
