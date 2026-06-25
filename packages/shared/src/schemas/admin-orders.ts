import { z } from "zod";

import {
  OrderRefundLineDtoSchema,
  OrderRefundSummaryDtoSchema,
} from "./payment";

/**
 * Admin Orders (A-02) contracts — FR-100–105. The list feeds the status-tabbed
 * orders table; the detail feeds the Order Detail drawer; cancel + assign-delivery
 * drive the admin actions. Everything is outlet-scoped to the caller's assigned
 * outlet by the API — these contracts never carry cross-outlet rows.
 */

// Full operational lifecycle, mirrors the DB OrderStatus enum (wider than the
// customer-facing `orderStatuses` in the package root).
export const adminOrderStatusSchema = z.enum([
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

export const adminOrderFulfillmentTypeSchema = z.enum([
  "delivery",
  "pickup",
  "walk_in",
]);

export const adminOrderTimingSchema = z.enum(["instant", "pre-order"]);

// Status filter tabs (FR-101). `scheduled` = upcoming pre-orders still in flight.
export const adminOrderStatusFilterSchema = z.enum([
  "all",
  "live",
  "scheduled",
  "completed",
  "cancelled",
]);

export const AdminOrderListQuerySchema = z.object({
  status: adminOrderStatusFilterSchema.default("all"),
  search: z.string().trim().min(1).max(120).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export const AdminOrderExportQuerySchema = z.object({
  status: adminOrderStatusFilterSchema.default("all"),
  search: z.string().trim().min(1).max(120).optional(),
});

export const adminOrderIdParamsSchema = z.object({
  id: z.uuid(),
});

export const AdminOrderCancelRequestSchema = z.object({
  reason: z.string().trim().min(1).max(500),
  notes: z.union([z.string().trim().min(1).max(1000), z.null()]).optional(),
});

export const AdminOrderAssignDeliveryRequestSchema = z.object({
  partnerUserId: z.uuid(),
  notes: z.union([z.string().trim().min(1).max(500), z.null()]).optional(),
});

export const AdminOrderListItemDtoSchema = z.object({
  id: z.uuid(),
  publicId: z.string(),
  displayReference: z.string(),
  status: adminOrderStatusSchema,
  fulfillmentType: adminOrderFulfillmentTypeSchema,
  timing: adminOrderTimingSchema,
  customerName: z.string(),
  customerPhone: z.string().nullable(),
  itemCount: z.number().int().nonnegative(),
  brandNames: z.array(z.string()),
  currencyCode: z.string(),
  totalMinor: z.number().int(),
  paidMinor: z.number().int(),
  balanceDueMinor: z.number().int(),
  placedAt: z.string(),
  scheduledFor: z.string().nullable(),
});

export const AdminOrderListCountsDtoSchema = z.object({
  all: z.number().int().nonnegative(),
  live: z.number().int().nonnegative(),
  scheduled: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative(),
  cancelled: z.number().int().nonnegative(),
});

export const AdminOrderListDtoSchema = z.object({
  currencyCode: z.string(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  counts: AdminOrderListCountsDtoSchema,
  orders: z.array(AdminOrderListItemDtoSchema),
});

const adminOrderItemDtoSchema = z.object({
  id: z.uuid(),
  menuItemId: z.uuid().nullable(),
  itemName: z.string(),
  brandId: z.uuid(),
  brandName: z.string(),
  kitchenId: z.uuid().nullable(),
  kitchenName: z.string().nullable(),
  categoryName: z.string().nullable(),
  quantity: z.number().int(),
  unitPriceMinor: z.number().int(),
  lineTotalMinor: z.number().int(),
  note: z.string().nullable(),
  status: z.string(),
});

const adminOrderPaymentDtoSchema = z.object({
  id: z.uuid(),
  type: z.string(),
  status: z.string(),
  gateway: z.string(),
  amountMinor: z.number().int(),
  currencyCode: z.string(),
  paidAt: z.string().nullable(),
  createdAt: z.string(),
});

const adminOrderAdjustmentDtoSchema = z.object({
  kind: z.string(),
  code: z.string(),
  name: z.string(),
  amountMinor: z.number().int(),
  rateBps: z.number().int().nullable(),
});

const adminOrderTimelineEventDtoSchema = z.object({
  id: z.uuid(),
  status: adminOrderStatusSchema,
  note: z.string().nullable(),
  createdAt: z.string(),
});

const adminOrderAmendmentDtoSchema = z.object({
  id: z.uuid(),
  reason: z.string().nullable(),
  previousTotalMinor: z.number().int(),
  newTotalMinor: z.number().int(),
  paymentAdjustmentMinor: z.number().int(),
  createdAt: z.string(),
});

const adminOrderDeliveryAssignmentDtoSchema = z.object({
  id: z.uuid(),
  partnerUserId: z.uuid().nullable(),
  status: z.string(),
  notes: z.string().nullable(),
  assignedAt: z.string().nullable(),
  acceptedAt: z.string().nullable(),
  pickedUpAt: z.string().nullable(),
  deliveredAt: z.string().nullable(),
  failedAt: z.string().nullable(),
});

const adminOrderPreOrderDtoSchema = z.object({
  id: z.uuid(),
  mode: z.string(),
  fulfillmentDate: z.string(),
  advanceDueMinor: z.number().int(),
  amendmentCutoffAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
});

export const AdminOrderDetailDtoSchema = z.object({
  id: z.uuid(),
  publicId: z.string(),
  displayReference: z.string(),
  status: adminOrderStatusSchema,
  fulfillmentType: adminOrderFulfillmentTypeSchema,
  timing: adminOrderTimingSchema,
  source: z.string(),
  currencyCode: z.string(),
  customer: z.object({
    name: z.string(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    note: z.string().nullable(),
  }),
  outlet: z.object({
    id: z.uuid(),
    code: z.string(),
    name: z.string(),
  }),
  deliveryAddress: z
    .object({
      recipient: z.string().nullable(),
      phone: z.string().nullable(),
      line1: z.string().nullable(),
      line2: z.string().nullable(),
      city: z.string().nullable(),
      postalCode: z.string().nullable(),
      instructions: z.string().nullable(),
    })
    .nullable(),
  totals: z.object({
    subtotalMinor: z.number().int(),
    deliveryFeeMinor: z.number().int(),
    taxMinor: z.number().int(),
    feeMinor: z.number().int(),
    discountMinor: z.number().int(),
    donationMinor: z.number().int(),
    giftCardMinor: z.number().int(),
    totalMinor: z.number().int(),
    paidMinor: z.number().int(),
    balanceDueMinor: z.number().int(),
  }),
  items: z.array(adminOrderItemDtoSchema),
  payments: z.array(adminOrderPaymentDtoSchema),
  refunds: OrderRefundSummaryDtoSchema,
  adjustments: z.array(adminOrderAdjustmentDtoSchema),
  timeline: z.array(adminOrderTimelineEventDtoSchema),
  amendments: z.array(adminOrderAmendmentDtoSchema),
  deliveryAssignment: adminOrderDeliveryAssignmentDtoSchema.nullable(),
  preOrder: adminOrderPreOrderDtoSchema.nullable(),
  placedAt: z.string(),
  scheduledFor: z.string().nullable(),
  confirmedAt: z.string().nullable(),
  readyAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
});

export const adminRefundStatusFilterSchema = z.enum([
  "pending",
  "initiated",
  "completed",
  "failed",
  "all",
]);

export const AdminRefundListQuerySchema = z.object({
  status: adminRefundStatusFilterSchema.default("pending"),
  search: z.string().trim().min(1).max(120).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export const AdminRefundListItemDtoSchema = OrderRefundLineDtoSchema.extend({
  orderDisplayReference: z.string(),
  customerName: z.string(),
  customerEmail: z.string().nullable(),
  outlet: z.object({
    id: z.uuid(),
    code: z.string(),
    name: z.string(),
  }),
});

export const AdminRefundListDtoSchema = z.object({
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  refunds: z.array(AdminRefundListItemDtoSchema),
});

export const adminRefundIdParamsSchema = z.object({
  id: z.uuid(),
});

export const AdminRefundAuditEventDtoSchema = z.object({
  id: z.uuid(),
  action: z.string(),
  actorUserId: z.uuid().nullable(),
  requestId: z.string().nullable(),
  createdAt: z.string(),
});

export const AdminRefundDetailDtoSchema = AdminRefundListItemDtoSchema.extend({
  paymentGatewayReference: z.string().nullable(),
  paymentExternalReference: z.string().nullable(),
  failureCode: z.string().nullable(),
  attemptCount: z.number().int().nonnegative(),
  lastAttemptAt: z.string().nullable(),
  nextAttemptAt: z.string().nullable(),
  idempotencyKey: z.string().nullable(),
  retryable: z.boolean(),
  auditEvents: z.array(AdminRefundAuditEventDtoSchema),
});

export const AdminOrderDeliveryPartnerDtoSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  staffCode: z.string(),
  phone: z.string().nullable(),
  isActive: z.boolean(),
  activeAssignmentCount: z.number().int().nonnegative(),
  vehicle: z
    .object({
      type: z.string().nullable(),
      registration: z.string().nullable(),
    })
    .nullable(),
});

export type AdminOrderStatus = z.infer<typeof adminOrderStatusSchema>;
export type AdminOrderFulfillmentType = z.infer<
  typeof adminOrderFulfillmentTypeSchema
>;
export type AdminOrderTiming = z.infer<typeof adminOrderTimingSchema>;
export type AdminOrderStatusFilter = z.infer<
  typeof adminOrderStatusFilterSchema
>;
export type AdminOrderListQuery = z.infer<typeof AdminOrderListQuerySchema>;
export type AdminOrderExportQuery = z.infer<typeof AdminOrderExportQuerySchema>;
export type AdminOrderIdParams = z.infer<typeof adminOrderIdParamsSchema>;
export type AdminOrderCancelRequest = z.infer<
  typeof AdminOrderCancelRequestSchema
>;
export type AdminOrderAssignDeliveryRequest = z.infer<
  typeof AdminOrderAssignDeliveryRequestSchema
>;
export type AdminOrderListItemDto = z.infer<typeof AdminOrderListItemDtoSchema>;
export type AdminOrderListCountsDto = z.infer<
  typeof AdminOrderListCountsDtoSchema
>;
export type AdminOrderListDto = z.infer<typeof AdminOrderListDtoSchema>;
export type AdminOrderDetailDto = z.infer<typeof AdminOrderDetailDtoSchema>;
export type AdminRefundStatusFilter = z.infer<
  typeof adminRefundStatusFilterSchema
>;
export type AdminRefundListQuery = z.infer<typeof AdminRefundListQuerySchema>;
export type AdminRefundListItemDto = z.infer<
  typeof AdminRefundListItemDtoSchema
>;
export type AdminRefundListDto = z.infer<typeof AdminRefundListDtoSchema>;
export type AdminRefundIdParams = z.infer<typeof adminRefundIdParamsSchema>;
export type AdminRefundAuditEventDto = z.infer<
  typeof AdminRefundAuditEventDtoSchema
>;
export type AdminRefundDetailDto = z.infer<typeof AdminRefundDetailDtoSchema>;
export type AdminOrderDeliveryPartnerDto = z.infer<
  typeof AdminOrderDeliveryPartnerDtoSchema
>;
