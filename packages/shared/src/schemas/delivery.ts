import { z } from "zod";

import {
  publicCustomerOrderStatusSchema,
  publicOrderPaymentMethodSchema,
} from "./checkout";
import {
  KdsDeliveryAssignmentDtoSchema,
  KdsOrderItemDtoSchema,
  KdsPaymentSummaryDtoSchema,
  kdsDeliveryStatusSchema,
} from "./kds";

export const deliveryAssignmentBucketSchema = z.enum([
  "assigned",
  "active",
  "completed",
]);

export const deliveryVehicleTypeSchema = z.enum([
  "bicycle",
  "scooter",
  "motorcycle",
  "car",
  "van",
  "on_foot",
]);

export const DeliveryOrderCardDtoSchema = z.object({
  id: z.string(),
  publicId: z.string(),
  displayReference: z.string(),
  status: publicCustomerOrderStatusSchema,
  assignmentStatus: kdsDeliveryStatusSchema,
  kitchenName: z.string().nullable(),
  outletCode: z.string(),
  pickupAddressShort: z.string().nullable(),
  dropAddressShort: z.string().nullable(),
  customerNameShort: z.string(),
  paymentSummary: KdsPaymentSummaryDtoSchema,
  paymentMethod: publicOrderPaymentMethodSchema.nullable(),
  currencyCode: z.string(),
  placedAt: z.string().datetime(),
  assignedAt: z.string().datetime().nullable(),
  pickedUpAt: z.string().datetime().nullable(),
  estimatedDeliveryMinutes: z.number().int().positive().nullable(),
  deliveredAt: z.string().datetime().nullable(),
  deliveryDurationSeconds: z.number().int().nonnegative().nullable(),
});

export const DeliveryPickupDtoSchema = z.object({
  outletId: z.string(),
  outletCode: z.string(),
  outletName: z.string(),
  address: z.string().nullable(),
  phone: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
});

export const DeliveryDropDtoSchema = z.object({
  recipientName: z.string(),
  contactPhone: z.string().nullable(),
  line1: z.string().nullable(),
  line2: z.string().nullable(),
  city: z.string().nullable(),
  postalCode: z.string().nullable(),
  instructions: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
});

export const DeliveryOrderDetailDtoSchema = z.object({
  id: z.string(),
  publicId: z.string(),
  displayReference: z.string(),
  status: publicCustomerOrderStatusSchema,
  assignmentStatus: kdsDeliveryStatusSchema,
  placedAt: z.string().datetime(),
  customerNote: z.string().nullable(),
  pickup: DeliveryPickupDtoSchema,
  drop: DeliveryDropDtoSchema,
  items: z.array(KdsOrderItemDtoSchema),
  paymentSummary: KdsPaymentSummaryDtoSchema,
  paymentMethod: publicOrderPaymentMethodSchema.nullable(),
  assignment: KdsDeliveryAssignmentDtoSchema,
  currencyCode: z.string(),
});

export const DeliveryProfileVehicleSchema = z
  .object({
    type: deliveryVehicleTypeSchema.nullable(),
    registration: z.string().nullable(),
  })
  .nullable();

export const DeliveryProfileOutletSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
});

export const DeliveryProfileDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  staffCode: z.string(),
  phone: z.string().nullable(),
  isActive: z.boolean(),
  role: z.literal("delivery_staff"),
  outlets: z.array(DeliveryProfileOutletSchema),
  vehicle: DeliveryProfileVehicleSchema,
});

export const DeliveryStaffAvailabilityDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  staffCode: z.string(),
  phone: z.string().nullable(),
  isActive: z.boolean(),
  vehicle: DeliveryProfileVehicleSchema,
  activeAssignmentCount: z.number().int().nonnegative(),
});

export const DeliveryHistoryQuerySchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  outletCode: z.string().trim().min(2).max(32).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const DeliveryListQuerySchema = z.object({
  bucket: deliveryAssignmentBucketSchema,
  outletCode: z.string().trim().min(2).max(32).optional(),
});

export const DeliveryFailedRequestSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});

export const DeliveryEtaRequestSchema = z.object({
  estimatedDeliveryMinutes: z.number().int().positive().max(24 * 60).nullable(),
});

export const DeliveryListResponseSchema = z.object({
  data: z.array(DeliveryOrderCardDtoSchema),
});

export const DeliveryDetailResponseSchema = z.object({
  data: DeliveryOrderDetailDtoSchema,
});

export const DeliveryProfileResponseSchema = z.object({
  data: DeliveryProfileDtoSchema,
});

export const DeliveryStaffAvailabilityListResponseSchema = z.object({
  data: z.array(DeliveryStaffAvailabilityDtoSchema),
});

export type DeliveryAssignmentBucket = z.infer<
  typeof deliveryAssignmentBucketSchema
>;
export type DeliveryVehicleType = z.infer<typeof deliveryVehicleTypeSchema>;
export type DeliveryOrderCardDto = z.infer<typeof DeliveryOrderCardDtoSchema>;
export type DeliveryPickupDto = z.infer<typeof DeliveryPickupDtoSchema>;
export type DeliveryDropDto = z.infer<typeof DeliveryDropDtoSchema>;
export type DeliveryOrderDetailDto = z.infer<
  typeof DeliveryOrderDetailDtoSchema
>;
export type DeliveryProfileVehicle = z.infer<
  typeof DeliveryProfileVehicleSchema
>;
export type DeliveryProfileOutlet = z.infer<typeof DeliveryProfileOutletSchema>;
export type DeliveryProfileDto = z.infer<typeof DeliveryProfileDtoSchema>;
export type DeliveryStaffAvailabilityDto = z.infer<
  typeof DeliveryStaffAvailabilityDtoSchema
>;
export type DeliveryHistoryQuery = z.infer<typeof DeliveryHistoryQuerySchema>;
export type DeliveryListQuery = z.infer<typeof DeliveryListQuerySchema>;
export type DeliveryFailedRequest = z.infer<typeof DeliveryFailedRequestSchema>;
export type DeliveryEtaRequest = z.infer<typeof DeliveryEtaRequestSchema>;
