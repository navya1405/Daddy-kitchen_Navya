"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Star } from "lucide-react";

import type {
  Market,
  SuperAdminAnalyticsQuery,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import {
  AnalyticsDateRangeControl,
  analyticsQueryFromState,
  type AnalyticsRangeState,
} from "@/components/superadmin/analytics/analytics-date-range-control";
import { StoreStatusBadge } from "@/components/superadmin/analytics/store-status-badge";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnalyticsStores } from "@/hooks/superadmin/analytics/use-analytics";
import { formatMoney } from "@/lib/money";

type Props = { market: Market };

export function StoresDirectory({ market }: Props) {
  const { locale } = marketDefaults[market];
  const [rangeState, setRangeState] = useState<AnalyticsRangeState>({
    range: "30d",
    from: "",
    to: "",
  });

  const query: SuperAdminAnalyticsQuery = useMemo(
    () => analyticsQueryFromState(rangeState),
    [rangeState],
  );

  const { data, isPending, isError, error } = useAnalyticsStores(market, query);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">
            Store-wise Analysis
          </h2>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">
            Pick a store to drill into its kitchen, fulfilment, and satisfaction
            breakdown.
          </p>
        </div>
        <AnalyticsDateRangeControl value={rangeState} onChange={setRangeState} />
      </section>

      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[160px] rounded-lg" />
          ))}
        </div>
      ) : isError || !data ? (
        <PageStatusPanel
          title="Couldn't load stores"
          description={error?.message ?? "Please try again in a moment."}
        />
      ) : data.stores.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No stores in this market yet.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.stores.map((store) => (
            <Link
              key={store.outletId}
              href={`/superadmin/stores/${store.outletId}`}
              className="group flex flex-col rounded-lg bg-card p-5 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] transition-shadow hover:shadow-[0_4px_16px_0_rgba(31,31,31,0.1)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-foreground">
                    {store.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {store.location ?? "—"}
                  </p>
                </div>
                <StoreStatusBadge status={store.status} />
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-3">
                <div>
                  <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Orders
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {store.orders.toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Revenue
                  </dt>
                  <dd className="mt-1 truncate text-sm font-semibold text-foreground">
                    {formatMoney(store.revenueMinor, store.currencyCode, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Rating
                  </dt>
                  <dd className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-warning">
                    {store.rating == null ? (
                      "—"
                    ) : (
                      <>
                        <Star className="size-3.5 fill-warning text-warning" />
                        {store.rating.toFixed(1)}
                      </>
                    )}
                  </dd>
                </div>
              </dl>

              <span className="mt-5 inline-flex items-center gap-1 text-[0.75rem] font-semibold text-primary group-hover:underline">
                View store analysis
                <ArrowRight className="size-3.5" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
