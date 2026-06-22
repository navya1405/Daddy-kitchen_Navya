import {
  DeliveryFailedRequestSchema,
  DeliveryEtaRequestSchema,
  DeliveryHistoryQuerySchema,
  DeliveryListQuerySchema,
} from "@repo/shared";
import { z } from "zod";

export const deliveryOrderParamsSchema = z.object({
  orderId: z.string().uuid(),
});

export const deliveryStaffAvailabilityParamsSchema = z.object({
  outletCode: z.string().trim().min(2).max(32),
});

export {
  DeliveryListQuerySchema,
  DeliveryHistoryQuerySchema,
  DeliveryFailedRequestSchema,
  DeliveryEtaRequestSchema,
};

export type DeliveryOrderParams = z.infer<typeof deliveryOrderParamsSchema>;
export type DeliveryStaffAvailabilityParams = z.infer<
  typeof deliveryStaffAvailabilityParamsSchema
>;
export type DeliveryListQueryInput = z.infer<typeof DeliveryListQuerySchema>;
export type DeliveryHistoryQueryInput = z.infer<
  typeof DeliveryHistoryQuerySchema
>;
export type DeliveryFailedRequestInput = z.infer<
  typeof DeliveryFailedRequestSchema
>;
export type DeliveryEtaRequestInput = z.infer<typeof DeliveryEtaRequestSchema>;
