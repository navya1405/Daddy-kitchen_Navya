import { useQuery } from "@tanstack/react-query";

import { deliveryKeys } from "@/lib/delivery/delivery-query-keys";
import { listDeliveryHistory } from "@/services/delivery/delivery.service";

export type UseDeliveryHistoryOptions = {
  from?: string;
  to?: string;
  outletCode?: string;
  enabled?: boolean;
};

export function useDeliveryHistory(options: UseDeliveryHistoryOptions = {}) {
  const { from, to, outletCode, enabled = true } = options;

  return useQuery({
    queryKey: deliveryKeys.history({ from, to, outletCode }),
    queryFn: () => listDeliveryHistory({ from, to, outletCode }),
    enabled,
    staleTime: 30_000,
  });
}
