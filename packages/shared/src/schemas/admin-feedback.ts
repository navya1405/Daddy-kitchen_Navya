import { z } from "zod";

/**
 * Admin Customer Feedback (A-10) contracts — FR-122–124. The list feeds the
 * outlet reviews table; reply persists an outlet response and flips the review
 * to "responded"; the item detail powers the per-menu-item histogram + review
 * cards (also reused by the Phase 4 Sales Report). Outlet-scoped by the API.
 */

export const adminFeedbackStatusSchema = z.enum([
  "pending",
  "responded",
  "hidden",
]);

export const adminFeedbackStatusFilterSchema = z.enum([
  "all",
  "pending",
  "responded",
  "hidden",
]);

export const AdminFeedbackListQuerySchema = z.object({
  status: adminFeedbackStatusFilterSchema.default("all"),
  search: z.string().trim().min(1).max(120).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export const adminFeedbackIdParamsSchema = z.object({
  id: z.uuid(),
});

export const adminFeedbackMenuItemParamsSchema = z.object({
  menuItemId: z.uuid(),
});

export const AdminFeedbackReplyRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

export const AdminFeedbackReplyDtoSchema = z.object({
  id: z.uuid(),
  message: z.string(),
  authorName: z.string().nullable(),
  createdAt: z.string(),
});

export const AdminFeedbackListItemReviewDtoSchema = z.object({
  id: z.uuid(),
  orderItemId: z.uuid().nullable(),
  menuItemId: z.uuid().nullable(),
  itemName: z.string().nullable(),
  rating: z.number().int().min(1).max(5),
  reviewText: z.string().nullable(),
});

export const AdminFeedbackListItemDtoSchema = z.object({
  id: z.uuid(),
  orderId: z.uuid(),
  orderPublicId: z.string(),
  orderReference: z.string(),
  brandId: z.uuid(),
  brandName: z.string(),
  customerName: z.string(),
  rating: z.number().int().min(0).max(5),
  reviewText: z.string().nullable(),
  status: adminFeedbackStatusSchema,
  items: z.array(AdminFeedbackListItemReviewDtoSchema),
  replies: z.array(AdminFeedbackReplyDtoSchema),
  createdAt: z.string(),
});

export const AdminFeedbackListCountsDtoSchema = z.object({
  all: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
  responded: z.number().int().nonnegative(),
  hidden: z.number().int().nonnegative(),
});

export const AdminFeedbackListDtoSchema = z.object({
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  counts: AdminFeedbackListCountsDtoSchema,
  feedback: z.array(AdminFeedbackListItemDtoSchema),
});

export const AdminFeedbackItemReviewDtoSchema = z.object({
  id: z.uuid(),
  rating: z.number().int().min(0).max(5),
  reviewText: z.string().nullable(),
  customerName: z.string(),
  orderReference: z.string(),
  createdAt: z.string(),
});

// 5→1 star histogram. Keyed by star count as strings for a stable JSON shape.
export const AdminFeedbackItemHistogramDtoSchema = z.object({
  "5": z.number().int().nonnegative(),
  "4": z.number().int().nonnegative(),
  "3": z.number().int().nonnegative(),
  "2": z.number().int().nonnegative(),
  "1": z.number().int().nonnegative(),
});

export const AdminFeedbackItemDetailDtoSchema = z.object({
  menuItemId: z.uuid(),
  menuItemName: z.string(),
  brandName: z.string().nullable(),
  averageRating: z.number().nullable(),
  reviewCount: z.number().int().nonnegative(),
  histogram: AdminFeedbackItemHistogramDtoSchema,
  reviews: z.array(AdminFeedbackItemReviewDtoSchema),
});

export type AdminFeedbackStatus = z.infer<typeof adminFeedbackStatusSchema>;
export type AdminFeedbackStatusFilter = z.infer<
  typeof adminFeedbackStatusFilterSchema
>;
export type AdminFeedbackListQuery = z.infer<
  typeof AdminFeedbackListQuerySchema
>;
export type AdminFeedbackIdParams = z.infer<typeof adminFeedbackIdParamsSchema>;
export type AdminFeedbackMenuItemParams = z.infer<
  typeof adminFeedbackMenuItemParamsSchema
>;
export type AdminFeedbackReplyRequest = z.infer<
  typeof AdminFeedbackReplyRequestSchema
>;
export type AdminFeedbackReplyDto = z.infer<typeof AdminFeedbackReplyDtoSchema>;
export type AdminFeedbackListItemReviewDto = z.infer<
  typeof AdminFeedbackListItemReviewDtoSchema
>;
export type AdminFeedbackListItemDto = z.infer<
  typeof AdminFeedbackListItemDtoSchema
>;
export type AdminFeedbackListCountsDto = z.infer<
  typeof AdminFeedbackListCountsDtoSchema
>;
export type AdminFeedbackListDto = z.infer<typeof AdminFeedbackListDtoSchema>;
export type AdminFeedbackItemReviewDto = z.infer<
  typeof AdminFeedbackItemReviewDtoSchema
>;
export type AdminFeedbackItemHistogramDto = z.infer<
  typeof AdminFeedbackItemHistogramDtoSchema
>;
export type AdminFeedbackItemDetailDto = z.infer<
  typeof AdminFeedbackItemDetailDtoSchema
>;
