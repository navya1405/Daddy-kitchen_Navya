import { useQuery } from "@tanstack/react-query";

import type { DeliveryAssignmentBucket } from "@repo/shared";

import { deliveryKeys } from "@/lib/delivery/delivery-query-keys";
import { listDeliveryOrders } from "@/services/delivery/delivery.service";

export const DELIVERY_ACTIVE_REFRESH_INTERVAL = 10_000;
export const DELIVERY_COMPLETED_REFRESH_INTERVAL = 60_000;

export type UseDeliveryOrdersOptions = {
  outletCode?: string;
  enabled?: boolean;
  refetchInterval?: number;
};

export function useDeliveryOrders(
  bucket: DeliveryAssignmentBucket,
  options: UseDeliveryOrdersOptions = {},
) {
  const defaultInterval =
    bucket === "completed"
      ? DELIVERY_COMPLETED_REFRESH_INTERVAL
      : DELIVERY_ACTIVE_REFRESH_INTERVAL;
  const { outletCode, enabled = true, refetchInterval = defaultInterval } =
    options;

  return useQuery({
    queryKey: deliveryKeys.list(bucket, outletCode),
    queryFn: () => listDeliveryOrders({ bucket, outletCode }),
    enabled,
    refetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
  });
}
