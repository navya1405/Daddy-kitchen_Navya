import { useQuery } from "@tanstack/react-query";

import { deliveryKeys } from "@/lib/delivery/delivery-query-keys";
import { getDeliveryOrder } from "@/services/delivery/delivery.service";

export type UseDeliveryOrderOptions = {
  enabled?: boolean;
  refetchInterval?: number;
};

export function useDeliveryOrder(
  orderId: string | undefined,
  options: UseDeliveryOrderOptions = {},
) {
  const { enabled = true, refetchInterval = 15_000 } = options;

  return useQuery({
    queryKey: orderId
      ? deliveryKeys.order(orderId)
      : [...deliveryKeys.orders(), "none"],
    queryFn: () => getDeliveryOrder(orderId!),
    enabled: Boolean(orderId) && enabled,
    refetchInterval,
    staleTime: 5_000,
  });
}
