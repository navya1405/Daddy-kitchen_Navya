import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { kdsKeys } from "@/lib/kds/kds-query-keys";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";
import { listKdsDeliveryStaff } from "@/services/kds/kds.service";

export function useKdsDeliveryStaff() {
  const outletCode = useCurrentOutletCode();

  return useQuery({
    queryKey: kdsKeys.deliveryStaff(outletCode),
    queryFn: () => listKdsDeliveryStaff(outletCode),
    enabled: Boolean(outletCode),
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
    placeholderData: keepPreviousData,
  });
}
