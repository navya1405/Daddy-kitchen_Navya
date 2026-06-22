import { z } from "zod";

import { publicCustomerOrderStatusSchema } from "./checkout";
import { publicFulfillmentTypeSchema } from "./catalog";

export const kdsStationSchema = z.enum(["kitchen", "counter"]);
export const kdsViewSchema = z.enum([
  "incoming",
  "queue",
  "active",
  "preorders",
  "ready",
  "in-progress",
  "history",
  "completed",
]);
export const kdsOrderTimingSchema = z.enum(["instant", "pre-order"]);
export const kdsPreorderStateSchema = z.enum([
  "scheduled",
  "due_soon",
  "active",
  "ready",
  "completed",
  "cancelled",
]);
export const kdsOrderItemStatusSchema = z.enum([
  "pending",
  "preparing",
  "ready",
  "dispatched",
  "cancelled",
]);
export const kdsDeliveryStatusSchema = z.enum([
  "pending",
  "assigned",
  "accepted",
  "picked_up",
  "en_route",
  "delivered",
  "failed",
  "cancelled",
]);
export const kdsCollectBalanceMethodSchema = z.enum([
  "cash",
  "card",
  "upi",
  "pay_at_pickup",
]);

export const KdsOutletDtoSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
});

export const KdsOrderItemDtoSchema = z.object({
  id: z.string(),
  menuItemId: z.string().nullable(),
  quantity: z.number().int().positive(),
  name: z.string(),
  note: z.string().nullable(),
  category: z
    .object({
      id: z.string().nullable(),
      name: z.string().nullable(),
    })
    .nullable(),
  kitchen: z
    .object({
      id: z.string(),
      name: z.string(),
    })
    .nullable(),
  status: kdsOrderItemStatusSchema,
  preparedAt: z.string().datetime().nullable(),
  readyAt: z.string().datetime().nullable(),
  dispatchedAt: z.string().datetime().nullable(),
});

export const KdsPaymentSummaryDtoSchema = z.object({
  paidMinor: z.number().int().nonnegative(),
  balanceDueMinor: z.number().int().nonnegative(),
  totalMinor: z.number().int().nonnegative(),
  paidInFull: z.boolean(),
});

export const KdsDeliveryAssignmentDtoSchema = z
  .object({
    id: z.string(),
    partnerUserId: z.string().nullable(),
    status: kdsDeliveryStatusSchema,
    notes: z.string().nullable(),
    assignedAt: z.string().datetime().nullable(),
    acceptedAt: z.string().datetime().nullable(),
    pickedUpAt: z.string().datetime().nullable(),
    estimatedDeliveryMinutes: z.number().int().positive().nullable(),
    deliveredAt: z.string().datetime().nullable(),
    failedAt: z.string().datetime().nullable(),
  })
  .nullable();

export const KdsPreOrderDtoSchema = z
  .object({
    id: z.string(),
    mode: z.string(),
    fulfillmentDate: z.string().datetime(),
    advanceDueMinor: z.number().int().nonnegative(),
    amendmentCutoffAt: z.string().datetime().nullable(),
    reconfirmedAt: z.string().datetime().nullable(),
    cancelledAt: z.string().datetime().nullable(),
  })
  .nullable();

export const KdsOrderCardDtoSchema = z.object({
  id: z.string(),
  publicId: z.string(),
  displayReference: z.string(),
  status: publicCustomerOrderStatusSchema,
  timing: kdsOrderTimingSchema,
  preorderState: kdsPreorderStateSchema.nullable(),
  fulfillmentType: publicFulfillmentTypeSchema.extract(["delivery", "pickup"]),
  channelLabel: z.string(),
  customerName: z.string(),
  customerPhone: z.string().nullable(),
  scheduledFor: z.string().datetime().nullable(),
  placedAt: z.string().datetime(),
  confirmedAt: z.string().datetime().nullable(),
  prepEtaMinutes: z.number().int().positive().nullable(),
  readyAt: z.string().datetime().nullable(),
  completedAt: z.string().datetime().nullable(),
  paidMinor: z.number().int().nonnegative(),
  balanceDueMinor: z.number().int().nonnegative(),
  totalMinor: z.number().int().nonnegative(),
  currencyCode: z.string(),
  payment: KdsPaymentSummaryDtoSchema,
  items: z.array(KdsOrderItemDtoSchema),
  deliveryAssignment: KdsDeliveryAssignmentDtoSchema.optional(),
});

export const KdsPreorderPlanningBrandDtoSchema = z.object({
  brandId: z.string(),
  brandName: z.string(),
  orderCount: z.number().int().nonnegative(),
  itemQuantity: z.number().int().nonnegative(),
});

export const KdsPreorderPlanningProductDtoSchema = z.object({
  menuItemId: z.string().nullable(),
  name: z.string(),
  brandName: z.string(),
  quantity: z.number().int().nonnegative(),
});

export const KdsPreorderPlanningScheduleDtoSchema = z.object({
  scheduledFor: z.string().datetime().nullable(),
  orderCount: z.number().int().nonnegative(),
  itemQuantity: z.number().int().nonnegative(),
});

export const KdsPreorderPlanningDtoSchema = z.object({
  totalPreorderCount: z.number().int().nonnegative(),
  totalItemQuantity: z.number().int().nonnegative(),
  brandBreakdown: z.array(KdsPreorderPlanningBrandDtoSchema),
  productQuantities: z.array(KdsPreorderPlanningProductDtoSchema),
  fulfillmentSchedule: z.array(KdsPreorderPlanningScheduleDtoSchema),
});

export const KdsOrderListDtoSchema = z.object({
  outlet: KdsOutletDtoSchema,
  station: kdsStationSchema,
  view: kdsViewSchema,
  generatedAt: z.string().datetime(),
  summary: z.object({
    total: z.number().int().nonnegative(),
    incoming: z.number().int().nonnegative().optional(),
    queue: z.number().int().nonnegative().optional(),
    active: z.number().int().nonnegative().optional(),
    ready: z.number().int().nonnegative().optional(),
    preordersToday: z.number().int().nonnegative().optional(),
    balanceDueMinor: z.number().int().nonnegative().optional(),
  }),
  preorderPlanning: KdsPreorderPlanningDtoSchema.optional(),
  orders: z.array(KdsOrderCardDtoSchema),
});

export const KdsStatusLogDtoSchema = z.object({
  id: z.string(),
  status: publicCustomerOrderStatusSchema,
  note: z.string().nullable(),
  metadata: z.unknown().nullable(),
  createdAt: z.string().datetime(),
});

export const KdsPaymentDtoSchema = z.object({
  id: z.string(),
  type: z.string(),
  status: z.string(),
  gateway: z.string(),
  amountMinor: z.number().int().nonnegative(),
  currencyCode: z.string(),
  paidAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});

export const KdsOrderDetailDtoSchema = KdsOrderCardDtoSchema.extend({
  outlet: KdsOutletDtoSchema,
  customer: z.object({
    name: z.string(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    note: z.string().nullable(),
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
  payments: z.array(KdsPaymentDtoSchema),
  statusLogs: z.array(KdsStatusLogDtoSchema),
  deliveryAssignment: KdsDeliveryAssignmentDtoSchema,
  preOrder: KdsPreOrderDtoSchema,
});

export const KdsOrderStatusRequestSchema = z.object({
  status: publicCustomerOrderStatusSchema.extract([
    "preparing",
    "ready",
    "dispatched",
    "delivered",
    "collected",
    "completed",
  ]),
  note: z.string().trim().max(500).optional(),
  station: kdsStationSchema.optional(),
});

export const KdsOrderCancelRequestSchema = z.object({
  reason: z.string().trim().min(1).max(500),
  station: kdsStationSchema.optional(),
});

export const KdsOrderAcceptRequestSchema = z.object({
  note: z.string().trim().max(500).optional(),
  prepEtaMinutes: z.number().int().positive().max(24 * 60).optional(),
  station: kdsStationSchema.optional(),
});

export const KdsOrderItemStatusRequestSchema = z.object({
  status: kdsOrderItemStatusSchema.extract(["preparing", "ready", "cancelled"]),
  note: z.string().trim().max(500).optional(),
});

export const KdsCollectBalanceRequestSchema = z.object({
  amountMinor: z.number().int().positive(),
  method: kdsCollectBalanceMethodSchema,
  reference: z.string().trim().max(160).optional(),
  note: z.string().trim().max(500).optional(),
});

export const KdsHandoverRequestSchema = z.object({
  note: z.string().trim().max(500).optional(),
});

export const KdsDeliveryAssignmentRequestSchema = z.object({
  partnerUserId: z.string().uuid().nullable().optional(),
  status: kdsDeliveryStatusSchema.optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const KdsDeliveryStatusRequestSchema = z.object({
  status: z.union([kdsDeliveryStatusSchema, z.literal("completed")]),
  note: z.string().trim().max(500).optional(),
});

export type KdsStation = z.infer<typeof kdsStationSchema>;
export type KdsView = z.infer<typeof kdsViewSchema>;
export type KdsOrderTiming = z.infer<typeof kdsOrderTimingSchema>;
export type KdsPreorderState = z.infer<typeof kdsPreorderStateSchema>;
export type KdsOrderItemStatus = z.infer<typeof kdsOrderItemStatusSchema>;
export type KdsDeliveryStatus = z.infer<typeof kdsDeliveryStatusSchema>;
export type KdsCollectBalanceMethod = z.infer<
  typeof kdsCollectBalanceMethodSchema
>;
export type KdsOutletDto = z.infer<typeof KdsOutletDtoSchema>;
export type KdsOrderItemDto = z.infer<typeof KdsOrderItemDtoSchema>;
export type KdsPaymentSummaryDto = z.infer<typeof KdsPaymentSummaryDtoSchema>;
export type KdsDeliveryAssignmentDto = z.infer<
  typeof KdsDeliveryAssignmentDtoSchema
>;
export type KdsPreOrderDto = z.infer<typeof KdsPreOrderDtoSchema>;
export type KdsOrderCardDto = z.infer<typeof KdsOrderCardDtoSchema>;
export type KdsPreorderPlanningBrandDto = z.infer<
  typeof KdsPreorderPlanningBrandDtoSchema
>;
export type KdsPreorderPlanningProductDto = z.infer<
  typeof KdsPreorderPlanningProductDtoSchema
>;
export type KdsPreorderPlanningScheduleDto = z.infer<
  typeof KdsPreorderPlanningScheduleDtoSchema
>;
export type KdsPreorderPlanningDto = z.infer<
  typeof KdsPreorderPlanningDtoSchema
>;
export type KdsOrderListDto = z.infer<typeof KdsOrderListDtoSchema>;
export type KdsStatusLogDto = z.infer<typeof KdsStatusLogDtoSchema>;
export type KdsPaymentDto = z.infer<typeof KdsPaymentDtoSchema>;
export type KdsOrderDetailDto = z.infer<typeof KdsOrderDetailDtoSchema>;
export type KdsOrderStatusRequest = z.infer<typeof KdsOrderStatusRequestSchema>;
export type KdsOrderCancelRequest = z.infer<typeof KdsOrderCancelRequestSchema>;
export type KdsOrderAcceptRequest = z.infer<typeof KdsOrderAcceptRequestSchema>;
export type KdsOrderItemStatusRequest = z.infer<
  typeof KdsOrderItemStatusRequestSchema
>;
export type KdsCollectBalanceRequest = z.infer<
  typeof KdsCollectBalanceRequestSchema
>;
export type KdsHandoverRequest = z.infer<typeof KdsHandoverRequestSchema>;
export type KdsDeliveryAssignmentRequest = z.infer<
  typeof KdsDeliveryAssignmentRequestSchema
>;
export type KdsDeliveryStatusRequest = z.infer<
  typeof KdsDeliveryStatusRequestSchema
>;
