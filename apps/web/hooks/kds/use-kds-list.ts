import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { kdsKeys } from "@/lib/kds/kds-query-keys";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";
import {
  listKdsOrders,
  type KdsListParams,
} from "@/services/kds/kds.service";

export type UseKdsListOptions = Omit<KdsListParams, "outletCode"> & {
  refetchInterval?: number;
  enabled?: boolean;
};

const DEFAULT_INTERVALS: Record<string, number> = {
  incoming: 10_000,
  queue: 10_000,
  active: 10_000,
  ready: 10_000,
  "in-progress": 10_000,
  preorders: 30_000,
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
    refetchOnWindowFocus: true,
    staleTime: 5_000,
    placeholderData: keepPreviousData,
  });
}
