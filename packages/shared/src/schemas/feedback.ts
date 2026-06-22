import { z } from "zod";

/**
 * Customer Feedback submission (write path) contracts. Distinct from
 * admin-feedback.ts (the admin read/reply side): these power the customer
 * "rate your order" flow. One submission per (order, brand) — per-dish ratings
 * are nested as items. New rows default to status "pending".
 */

export const customerFeedbackRatingSchema = z.number().int().min(1).max(5);

const feedbackReviewTextSchema = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .transform((value) => (value ? value : undefined));

export const CustomerFeedbackItemSubmitSchema = z.object({
  orderItemId: z.uuid(),
  rating: customerFeedbackRatingSchema,
  reviewText: feedbackReviewTextSchema,
});

export const CustomerFeedbackSubmitRequestSchema = z.object({
  brandId: z.uuid(),
  rating: customerFeedbackRatingSchema,
  reviewText: feedbackReviewTextSchema,
  items: z.array(CustomerFeedbackItemSubmitSchema).max(100).optional(),
});

export const customerFeedbackStatusSchema = z.enum([
  "pending",
  "responded",
  "hidden",
]);

export const CustomerFeedbackItemDtoSchema = z.object({
  id: z.uuid(),
  orderItemId: z.uuid().nullable(),
  menuItemId: z.uuid().nullable(),
  rating: z.number().int().min(1).max(5),
  reviewText: z.string().nullable(),
});

export const CustomerFeedbackReplyDtoSchema = z.object({
  id: z.uuid(),
  message: z.string(),
  authorName: z.string().nullable(),
  createdAt: z.string(),
});

export const CustomerFeedbackDtoSchema = z.object({
  id: z.uuid(),
  brandId: z.uuid(),
  rating: z.number().int().min(1).max(5),
  reviewText: z.string().nullable(),
  status: customerFeedbackStatusSchema,
  items: z.array(CustomerFeedbackItemDtoSchema),
  replies: z.array(CustomerFeedbackReplyDtoSchema).default([]),
  createdAt: z.string(),
});

export const CustomerFeedbackBrandEligibilityDtoSchema = z.object({
  brandId: z.uuid(),
  brandName: z.string(),
  alreadySubmitted: z.boolean(),
  eligible: z.boolean(),
  feedback: CustomerFeedbackDtoSchema.nullable(),
});

export const CustomerFeedbackEligibilityDtoSchema = z.object({
  publicId: z.string(),
  status: z.string(),
  fulfilled: z.boolean(),
  brands: z.array(CustomerFeedbackBrandEligibilityDtoSchema),
});

export type CustomerFeedbackItemSubmit = z.infer<
  typeof CustomerFeedbackItemSubmitSchema
>;
export type CustomerFeedbackSubmitRequest = z.infer<
  typeof CustomerFeedbackSubmitRequestSchema
>;
export type CustomerFeedbackStatus = z.infer<
  typeof customerFeedbackStatusSchema
>;
export type CustomerFeedbackItemDto = z.infer<
  typeof CustomerFeedbackItemDtoSchema
>;
export type CustomerFeedbackReplyDto = z.infer<
  typeof CustomerFeedbackReplyDtoSchema
>;
export type CustomerFeedbackDto = z.infer<typeof CustomerFeedbackDtoSchema>;
export type CustomerFeedbackBrandEligibilityDto = z.infer<
  typeof CustomerFeedbackBrandEligibilityDtoSchema
>;
export type CustomerFeedbackEligibilityDto = z.infer<
  typeof CustomerFeedbackEligibilityDtoSchema
>;
