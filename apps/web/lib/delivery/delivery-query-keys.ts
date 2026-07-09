import type { DeliveryAssignmentBucket } from "@repo/shared";

export const deliveryKeys = {
  all: ["delivery"] as const,
  me: () => [...deliveryKeys.all, "me"] as const,
  orders: () => [...deliveryKeys.all, "orders"] as const,
  list: (bucket: DeliveryAssignmentBucket, outletCode?: string) =>
    [...deliveryKeys.orders(), bucket, outletCode ?? null] as const,
  order: (orderId: string) =>
    [...deliveryKeys.orders(), "detail", orderId] as const,
  history: (params: {
    from?: string;
    to?: string;
    outletCode?: string;
    limit?: number;
  }) => [...deliveryKeys.all, "history", params] as const,
};
