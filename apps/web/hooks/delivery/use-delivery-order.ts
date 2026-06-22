import { useQuery } from "@tanstack/react-query";

import { deliveryKeys } from "@/lib/delivery/delivery-query-keys";
import { getDeliveryOrder } from "@/services/delivery/delivery.service";

export const DELIVERY_DETAIL_REFRESH_INTERVAL = 10_000;

export type UseDeliveryOrderOptions = {
  enabled?: boolean;
  refetchInterval?: number;
};

export function useDeliveryOrder(
  orderId: string | undefined,
  options: UseDeliveryOrderOptions = {},
) {
  const {
    enabled = true,
    refetchInterval = DELIVERY_DETAIL_REFRESH_INTERVAL,
  } = options;

  return useQuery({
    queryKey: orderId
      ? deliveryKeys.order(orderId)
      : [...deliveryKeys.orders(), "none"],
    queryFn: () => getDeliveryOrder(orderId!),
    enabled: Boolean(orderId) && enabled,
    refetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
  });
}
