import {
  KdsCollectBalanceRequestSchema,
  KdsDeliveryAssignmentRequestSchema,
  KdsDeliveryStatusRequestSchema,
  KdsHandoverRequestSchema,
  KdsOrderAcceptRequestSchema,
  KdsOrderCancelRequestSchema,
  KdsOrderItemStatusRequestSchema,
  KdsOrderStatusRequestSchema,
  kdsStationSchema,
  kdsViewSchema,
} from "@repo/shared";
import { z } from "zod";

const outletCodeSchema = z
  .string()
  .trim()
  .min(2)
  .max(32)
  .regex(/^[A-Za-z0-9-]+$/, {
    message: "Outlet code must use letters, numbers, and hyphens only.",
  });

const commaListSchema = z.preprocess(
  (value) => {
    if (Array.isArray(value)) {
      return value.flatMap((item) => String(item).split(","));
    }

    if (typeof value === "string") {
      return value.split(",");
    }

    return value;
  },
  z.array(z.string().trim().min(1)).optional(),
);

const timingListSchema = commaListSchema.pipe(
  z.array(z.enum(["instant", "pre-order"])).optional(),
);
const fulfillmentTypeListSchema = commaListSchema.pipe(
  z.array(z.enum(["delivery", "pickup"])).optional(),
);

export const kdsListParamsSchema = z.object({
  outletCode: outletCodeSchema,
  station: kdsStationSchema,
  view: kdsViewSchema,
});

export const kdsOrderParamsSchema = z.object({
  outletCode: outletCodeSchema,
  orderId: z.string().uuid(),
});

export const kdsOrderItemParamsSchema = kdsOrderParamsSchema.extend({
  itemId: z.string().uuid(),
});

export const kdsListQuerySchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  timing: timingListSchema,
  fulfillmentType: fulfillmentTypeListSchema,
  categoryIds: commaListSchema,
});

export {
  KdsCollectBalanceRequestSchema,
  KdsDeliveryAssignmentRequestSchema,
  KdsDeliveryStatusRequestSchema,
  KdsHandoverRequestSchema,
  KdsOrderAcceptRequestSchema,
  KdsOrderCancelRequestSchema,
  KdsOrderItemStatusRequestSchema,
  KdsOrderStatusRequestSchema,
};

export type KdsListParams = z.infer<typeof kdsListParamsSchema>;
export type KdsOrderParams = z.infer<typeof kdsOrderParamsSchema>;
export type KdsOrderItemParams = z.infer<typeof kdsOrderItemParamsSchema>;
export type KdsListQuery = z.infer<typeof kdsListQuerySchema>;
