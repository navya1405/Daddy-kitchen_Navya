import { useQuery } from "@tanstack/react-query";

import { kdsKeys } from "@/lib/kds/kds-query-keys";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";
import { getKdsOrder } from "@/services/kds/kds.service";

export type UseKdsOrderOptions = {
  refetchInterval?: number;
  enabled?: boolean;
};

export function useKdsOrder(
  orderId: string | undefined,
  options: UseKdsOrderOptions = {},
) {
  const outletCode = useCurrentOutletCode();
  const { refetchInterval = 15_000, enabled = true } = options;

  return useQuery({
    queryKey: orderId
      ? kdsKeys.order(outletCode, orderId)
      : [...kdsKeys.orders(outletCode), "none"],
    queryFn: () => getKdsOrder(outletCode, orderId!),
    enabled: Boolean(orderId) && Boolean(outletCode) && enabled,
    refetchInterval,
    staleTime: 5_000,
  });
}
