import { useQuery } from "@tanstack/react-query";

import { deliveryKeys } from "@/lib/delivery/delivery-query-keys";
import { listDeliveryHistory } from "@/services/delivery/delivery.service";

export const DELIVERY_HISTORY_REFRESH_INTERVAL = 60_000;

export type UseDeliveryHistoryOptions = {
  from?: string;
  to?: string;
  outletCode?: string;
  limit?: number;
  enabled?: boolean;
  refetchInterval?: number;
};

export function useDeliveryHistory(options: UseDeliveryHistoryOptions = {}) {
  const {
    from,
    to,
    outletCode,
    limit,
    enabled = true,
    refetchInterval = DELIVERY_HISTORY_REFRESH_INTERVAL,
  } = options;

  return useQuery({
    queryKey: deliveryKeys.history({ from, to, outletCode, limit }),
    queryFn: () => listDeliveryHistory({ from, to, outletCode, limit }),
    enabled,
    refetchInterval,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });
}
