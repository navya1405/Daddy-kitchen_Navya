import { useQueries } from "@tanstack/react-query";
import type { KdsStation, KdsView } from "@repo/shared";

import {
  KDS_FAST_REFRESH_INTERVAL,
} from "@/hooks/kds/use-kds-list";
import { kdsKeys } from "@/lib/kds/kds-query-keys";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";
import { listKdsOrders } from "@/services/kds/kds.service";

const COUNT_VIEWS = [
  "incoming",
  "queue",
  "active",
  "preorders",
  "ready",
] as const satisfies readonly KdsView[];

type CountView = (typeof COUNT_VIEWS)[number];
type CountResult = Record<CountView, number | null>;

const station: KdsStation = "kitchen";

function countFrom(data: Awaited<ReturnType<typeof listKdsOrders>> | undefined) {
  if (!data) return null;
  return data.summary.total ?? data.orders.length;
}

export function useKdsTabCounts(): CountResult {
  const outletCode = useCurrentOutletCode();
  const results = useQueries({
    queries: COUNT_VIEWS.map((view) => {
      const filters = {
        search: undefined,
        timing: undefined,
        fulfillmentType: undefined,
        categoryIds: undefined,
      };
      return {
        queryKey: kdsKeys.list(outletCode, station, view, filters),
        queryFn: () => listKdsOrders({ outletCode, station, view }),
        enabled: Boolean(outletCode),
        refetchInterval: KDS_FAST_REFRESH_INTERVAL,
        refetchIntervalInBackground: true,
        refetchOnWindowFocus: true,
        staleTime: 2_000,
      };
    }),
  });

  return COUNT_VIEWS.reduce((acc, view, index) => {
    acc[view] = countFrom(results[index]?.data);
    return acc;
  }, {} as CountResult);
}
