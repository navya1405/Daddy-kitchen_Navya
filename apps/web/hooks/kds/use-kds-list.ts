import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { kdsKeys } from "@/lib/kds/kds-query-keys";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";
import { listKdsOrders, type KdsListParams } from "@/services/kds/kds.service";

export const KDS_FAST_REFRESH_INTERVAL = 5_000;

export type UseKdsListOptions = Omit<KdsListParams, "outletCode"> & {
  refetchInterval?: number;
  enabled?: boolean;
};

const DEFAULT_INTERVALS: Record<string, number> = {
  incoming: KDS_FAST_REFRESH_INTERVAL,
  queue: KDS_FAST_REFRESH_INTERVAL,
  active: KDS_FAST_REFRESH_INTERVAL,
  ready: KDS_FAST_REFRESH_INTERVAL,
  "in-progress": KDS_FAST_REFRESH_INTERVAL,
  preorders: 15_000,
  completed: 60_000,
  history: 60_000,
};

export function useKdsList(options: UseKdsListOptions) {
  const outletCode = useCurrentOutletCode();
  const {
    refetchInterval,
    enabled = true,
    station,
    view,
    search,
    timing,
    fulfillmentType,
    categoryIds,
  } = options;

  const filters = { search, timing, fulfillmentType, categoryIds };

  return useQuery({
    queryKey: kdsKeys.list(outletCode, station, view, filters),
    queryFn: () =>
      listKdsOrders({
        outletCode,
        station,
        view,
        search,
        timing,
        fulfillmentType,
        categoryIds,
      }),
    enabled: enabled && Boolean(outletCode),
    refetchInterval: refetchInterval ?? DEFAULT_INTERVALS[view] ?? 15_000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
    placeholderData: keepPreviousData,
  });
}
