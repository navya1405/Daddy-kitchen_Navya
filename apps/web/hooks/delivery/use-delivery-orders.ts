import { useQuery } from "@tanstack/react-query";

import type { DeliveryAssignmentBucket } from "@repo/shared";

import { deliveryKeys } from "@/lib/delivery/delivery-query-keys";
import { listDeliveryOrders } from "@/services/delivery/delivery.service";

export type UseDeliveryOrdersOptions = {
  outletCode?: string;
  enabled?: boolean;
  refetchInterval?: number;
};

export function useDeliveryOrders(
  bucket: DeliveryAssignmentBucket,
  options: UseDeliveryOrdersOptions = {},
) {
  const { outletCode, enabled = true, refetchInterval = 15_000 } = options;

  return useQuery({
    queryKey: deliveryKeys.list(bucket, outletCode),
    queryFn: () => listDeliveryOrders({ bucket, outletCode }),
    enabled,
    refetchInterval,
    staleTime: 5_000,
  });
}
