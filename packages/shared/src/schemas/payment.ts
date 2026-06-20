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

export const refundStatusSchema = z.enum(["pending", "completed", "failed"]);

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
  providerRef: z.string(),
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
export type NormalizedWebhookEventKind = z.infer<
  typeof normalizedWebhookEventKindSchema
>;
export type PublicPaymentIntentRequest = z.infer<
  typeof PublicPaymentIntentRequestSchema
>;
export type PublicPaymentIntentDto = z.infer<
  typeof PublicPaymentIntentDtoSchema
>;
export type PaymentRefundRequest = z.infer<typeof PaymentRefundRequestSchema>;
export type PaymentRefundDto = z.infer<typeof PaymentRefundDtoSchema>;
export type NormalizedWebhookEvent = z.infer<
  typeof NormalizedWebhookEventSchema
>;
export type PaymentWebhookProviderParams = z.infer<
  typeof paymentWebhookProviderParamsSchema
>;
