import { z } from "zod";

const paymentProviderSchema = z.enum(["stripe", "razorpay"]);
const paymentMarketSchema = z.enum(["UK", "IN"]);

export const paymentTypeSchema = z.enum([
  "full",
  "advance",
  "remaining",
  "amendment",
  "gift_card",
  "complimentary",
]);

export const paymentStatusSchema = z.enum([
  "pending",
  "completed",
  "failed",
  "refunded",
]);

export const refundStatusSchema = z.enum([
  "pending",
  "initiated",
  "completed",
  "failed",
]);

export const refundMethodSchema = z.enum([
  "card",
  "gift_card",
  "manual",
  "unknown",
]);

export const OrderRefundLineDtoSchema = z.object({
  id: z.string().uuid(),
  orderId: z.string().uuid(),
  orderPublicId: z.string(),
  paymentId: z.string().uuid(),
  method: refundMethodSchema,
  gateway: z.string(),
  status: refundStatusSchema,
  amountMinor: z.number().int().nonnegative(),
  currencyCode: z.string().trim().length(3),
  reason: z.string().nullable(),
  gatewayReference: z.string().nullable(),
  failureMessage: z.string().nullable(),
  createdAt: z.string().datetime(),
  processedAt: z.string().datetime().nullable(),
});

export const OrderRefundSummaryDtoSchema = z.object({
  totalRefundableMinor: z.number().int().nonnegative(),
  totalRefundedMinor: z.number().int().nonnegative(),
  totalPendingMinor: z.number().int().nonnegative(),
  totalFailedMinor: z.number().int().nonnegative(),
  lines: z.array(OrderRefundLineDtoSchema),
});

export const OrderRefundPreviewLineDtoSchema = z.object({
  paymentId: z.string().uuid(),
  method: refundMethodSchema,
  gateway: z.string(),
  paidMinor: z.number().int().nonnegative(),
  alreadyRefundedMinor: z.number().int().nonnegative(),
  refundableMinor: z.number().int().nonnegative(),
  currencyCode: z.string().trim().length(3),
});

export const OrderRefundPreviewDtoSchema = z.object({
  orderId: z.string().uuid(),
  orderPublicId: z.string(),
  currencyCode: z.string().trim().length(3),
  paidMinor: z.number().int().nonnegative(),
  alreadyRefundedMinor: z.number().int().nonnegative(),
  refundableMinor: z.number().int().nonnegative(),
  nonRefundableMinor: z.number().int().nonnegative(),
  lines: z.array(OrderRefundPreviewLineDtoSchema),
});

export const normalizedWebhookEventKindSchema = z.enum([
  "succeeded",
  "failed",
  "refunded",
  "ignored",
]);

export const PublicPaymentIntentRequestSchema = z.object({
  orderPublicId: z.string().trim().min(1).max(64),
  paymentType: paymentTypeSchema
    .extract(["full", "advance", "remaining", "amendment"])
    .default("full"),
  amountMinor: z.number().int().positive(),
  currencyCode: z
    .string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase()),
});

export const PublicPaymentIntentDtoSchema = z.object({
  paymentId: z.string().uuid(),
  provider: paymentProviderSchema,
  providerRef: z.string(),
  clientSecret: z.string().optional(),
  redirectUrl: z.string().url().optional(),
});

export const PublicOnlineOrderPaymentStatusDtoSchema = z.object({
  paymentId: z.string().uuid(),
  status: paymentStatusSchema.extract(["pending", "completed", "failed"]),
  orderPublicId: z.string().nullable(),
  failureMessage: z.string().nullable(),
  // Amount and currency of the online payment, surfaced so a failed-payment
  // retry can render the Stripe panel without a separate lookup.
  amountMinor: z.number().int().nonnegative(),
  currencyCode: z.string().trim().length(3),
  // Handoff payment the customer can fall back to if the online payment fails
  // (`cod` for delivery, `pay_at_pickup` for pickup). Null once an order exists
  // or when no handoff fallback applies to this order.
  handoffMethod: z.enum(["cod", "pay_at_pickup"]).nullable(),
});

export const publicOnlineOrderPaymentParamsSchema = z.object({
  paymentId: z.string().uuid(),
});

export const PaymentRefundRequestSchema = z.object({
  paymentId: z.string().uuid(),
  amountMinor: z.number().int().positive(),
  reason: z.string().trim().min(1).max(500).optional(),
});

export const PaymentRefundDtoSchema = z.object({
  providerRef: z.string(),
  status: refundStatusSchema,
});

export const NormalizedWebhookEventSchema = z.object({
  id: z.string(),
  provider: paymentProviderSchema,
  kind: normalizedWebhookEventKindSchema,
  orderId: z.string().uuid().optional(),
  paymentId: z.string().uuid().optional(),
  refundId: z.string().uuid().optional(),
  providerRef: z.string(),
  paymentProviderRef: z.string().optional(),
  refundProviderRef: z.string().optional(),
  refundStatus: refundStatusSchema.optional(),
  amountMinor: z.number().int().nonnegative().optional(),
  currencyCode: z.string().trim().length(3).optional(),
  market: paymentMarketSchema.optional(),
  failureCode: z.string().optional(),
  failureMessage: z.string().optional(),
  // Raw instrument type the provider reports (e.g. "card", "upi"). Passed
  // through verbatim — no mapping — so the UI can show exactly what was used.
  instrument: z.string().optional(),
  occurredAt: z.string().datetime().optional(),
});

export const paymentWebhookProviderParamsSchema = z.object({
  provider: paymentProviderSchema,
});

export type PaymentType = z.infer<typeof paymentTypeSchema>;
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;
export type RefundStatus = z.infer<typeof refundStatusSchema>;
export type RefundMethod = z.infer<typeof refundMethodSchema>;
export type OrderRefundLineDto = z.infer<typeof OrderRefundLineDtoSchema>;
export type OrderRefundSummaryDto = z.infer<typeof OrderRefundSummaryDtoSchema>;
export type OrderRefundPreviewLineDto = z.infer<
  typeof OrderRefundPreviewLineDtoSchema
>;
export type OrderRefundPreviewDto = z.infer<typeof OrderRefundPreviewDtoSchema>;
export type NormalizedWebhookEventKind = z.infer<
  typeof normalizedWebhookEventKindSchema
>;
export type PublicPaymentIntentRequest = z.infer<
  typeof PublicPaymentIntentRequestSchema
>;
export type PublicPaymentIntentDto = z.infer<
  typeof PublicPaymentIntentDtoSchema
>;
export type PublicOnlineOrderPaymentStatusDto = z.infer<
  typeof PublicOnlineOrderPaymentStatusDtoSchema
>;
export type PublicOnlineOrderPaymentParams = z.infer<
  typeof publicOnlineOrderPaymentParamsSchema
>;
export type PaymentRefundRequest = z.infer<typeof PaymentRefundRequestSchema>;
export type PaymentRefundDto = z.infer<typeof PaymentRefundDtoSchema>;
export type NormalizedWebhookEvent = z.infer<
  typeof NormalizedWebhookEventSchema
>;
export type PaymentWebhookProviderParams = z.infer<
  typeof paymentWebhookProviderParamsSchema
>;
