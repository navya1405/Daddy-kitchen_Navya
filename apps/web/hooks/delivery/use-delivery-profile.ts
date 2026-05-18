import { useQuery } from "@tanstack/react-query";

import { deliveryKeys } from "@/lib/delivery/delivery-query-keys";
import { getDeliveryProfile } from "@/services/delivery/delivery.service";

export type UseDeliveryProfileOptions = {
  enabled?: boolean;
};

export function useDeliveryProfile(options: UseDeliveryProfileOptions = {}) {
  return useQuery({
    queryKey: deliveryKeys.me(),
    queryFn: getDeliveryProfile,
    enabled: options.enabled ?? true,
    staleTime: 60_000,
  });
}
