"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Smile,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import type { ComponentType } from "react";

import type { Market, SuperAdminAnalyticsQuery } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import {
  AnalyticsDateRangeControl,
  analyticsQueryFromState,
  type AnalyticsRangeState,
} from "@/components/superadmin/analytics/analytics-date-range-control";
import {
  InfoTooltip,
  NPS_TOOLTIP,
} from "@/components/superadmin/analytics/info-tooltip";
import { RevenueBreakdown } from "@/components/superadmin/analytics/revenue-breakdown";
import { StoreStatusBadge } from "@/components/superadmin/analytics/store-status-badge";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerStack, ShimmerTable } from "@/components/shared/skeletons/shimmer-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAnalyticsBrandPerformance,
  useAnalyticsKpis,
  useAnalyticsOrdersByKitchen,
  useAnalyticsRevenueByRestaurant,
  useAnalyticsStores,
} from "@/hooks/superadmin/analytics/use-analytics";
import { formatMoney } from "@/lib/money";

type Props = { market: Market };

const COUNTRY_LABEL: Record<Market, string> = {
  UK: "United Kingdom",
  IN: "India",
};

function useMoney(market: Market) {
  const { locale } = marketDefaults[market];
  return (amountMinor: number, currencyCode: string) =>
    formatMoney(amountMinor, currencyCode, locale);
}

export function AnalyticsManager({ market }: Props) {
  const [rangeState, setRangeState] = useState<AnalyticsRangeState>({
    range: "30d",
    from: "",
    to: "",
  });

  const query: SuperAdminAnalyticsQuery = useMemo(
    () => analyticsQueryFromState(rangeState),
    [rangeState],
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">
            Platform Analytics
          </h2>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">
            All restaurants · {COUNTRY_LABEL[market]} · Single currency
          </p>
        </div>
        <AnalyticsDateRangeControl value={rangeState} onChange={setRangeState} />
      </section>

      <KpiCards market={market} query={query} />
      <RevenueByRestaurant market={market} query={query} />
      <div className="grid gap-6 lg:grid-cols-2">
        <OrdersByKitchen market={market} query={query} />
        <BrandPerformance market={market} query={query} />
      </div>
      <StoreCards market={market} query={query} />
    </div>
  );
}

function KpiCards({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminAnalyticsQuery;
}) {
  const money = useMoney(market);
  const { data, isPending, isError, error } = useAnalyticsKpis(market, query);

  if (isPending) {
    return <AnalyticsKpiCardsShimmer />;
  }

  if (isError || !data) {
    return (
      <PageStatusPanel
        title="Couldn't load analytics KPIs"
        description={error?.message ?? "Please try again in a moment."}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        icon={TrendingUp}
        label="Total Revenue"
        value={money(data.revenueMinor, data.currencyCode)}
        footer={
          <RevenueBreakdown
            itemsMinor={data.itemsRevenueMinor}
            additionalChargesMinor={data.additionalChargesMinor}
            format={(amountMinor) => money(amountMinor, data.currencyCode)}
          />
        }
      />
      <KpiCard
        icon={ShoppingBag}
        label="Total Orders"
        value={data.totalOrders.toLocaleString()}
      />
      <KpiCard
        icon={Users}
        label="Active Customers"
        value={data.activeCustomers.toLocaleString()}
        footer="Ordered in this period"
      />
      <KpiCard
        icon={Smile}
        label="NPS"
        info={<InfoTooltip text={NPS_TOOLTIP} label="What is NPS?" />}
        value={data.nps == null ? "—" : data.nps.toString()}
        footer={
          data.averageRating == null
            ? `${data.npsResponses.toLocaleString()} responses`
            : `${data.averageRating.toFixed(1)} ★ · ${data.npsResponses.toLocaleString()} responses`
        }
      />
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  footer,
  info,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  footer?: React.ReactNode;
  info?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1 text-[0.6875rem] font-medium text-muted-foreground">
          {label}
          {info}
        </p>
        <Icon className="size-4 text-primary" />
      </div>
      <p className="mt-2 truncate text-2xl font-bold leading-none text-foreground sm:text-[1.625rem]">
        {value}
      </p>
      {footer ? (
        <div className="mt-3 text-[0.6875rem] text-muted-foreground">{footer}</div>
      ) : null}
    </div>
  );
}

function RevenueByRestaurant({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminAnalyticsQuery;
}) {
  const money = useMoney(market);
  const { data, isPending, isError } = useAnalyticsRevenueByRestaurant(
    market,
    query,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Revenue by Restaurant</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isPending ? (
          <RevenueByRestaurantShimmer />
        ) : isError || !data ? (
          <p className="text-sm text-destructive">
            Couldn&apos;t load restaurant revenue.
          </p>
        ) : data.restaurants.length === 0 ? (
          <EmptyHint>No revenue in this period.</EmptyHint>
        ) : (
          data.restaurants.map((restaurant) => (
            <div key={restaurant.outletId} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">
                  {restaurant.name}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {money(restaurant.revenueMinor, data.currencyCode)} ·{" "}
                  {restaurant.percentOfTotal}%
                </span>
              </div>
              <Progress value={restaurant.percentOfTotal} className="h-2" />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function OrdersByKitchen({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminAnalyticsQuery;
}) {
  const { data, isPending, isError } = useAnalyticsOrdersByKitchen(
    market,
    query,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Orders by Kitchen</CardTitle>
        <p className="text-xs text-muted-foreground">
          Brand lines ranked by order volume.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {isPending ? (
          <OrdersByKitchenShimmer />
        ) : isError || !data ? (
          <p className="text-sm text-destructive">
            Couldn&apos;t load kitchen orders.
          </p>
        ) : data.kitchens.length === 0 ? (
          <EmptyHint>No orders in this period.</EmptyHint>
        ) : (
          data.kitchens.map((kitchen) => (
            <div key={kitchen.brandId} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">
                  {kitchen.brandName}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {kitchen.orders.toLocaleString()} orders · {kitchen.percentOfTotal}
                  %
                </span>
              </div>
              <Progress value={kitchen.percentOfTotal} className="h-2" />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function BrandPerformance({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminAnalyticsQuery;
}) {
  const money = useMoney(market);
  const { data, isPending, isError } = useAnalyticsBrandPerformance(
    market,
    query,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Brand Performance</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {isPending ? (
          <BrandPerformanceTableShimmer />
        ) : isError || !data ? (
          <p className="p-6 text-sm text-destructive">
            Couldn&apos;t load brand performance.
          </p>
        ) : data.brands.length === 0 ? (
          <div className="p-6">
            <EmptyHint>No brand activity in this period.</EmptyHint>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Brand</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Avg Order</TableHead>
                  <TableHead>Top Outlet</TableHead>
                  <TableHead className="text-right">Rating</TableHead>
                  <TableHead className="text-right">vs Prev</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.brands.map((brand) => (
                  <TableRow key={brand.brandId}>
                    <TableCell className="font-medium text-foreground">
                      {brand.brandName}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {brand.orders.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {money(brand.revenueMinor, data.currencyCode)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {money(brand.avgOrderMinor, data.currencyCode)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {brand.topOutlet?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {brand.rating == null ? "—" : brand.rating.toFixed(1)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <DeltaPct value={brand.revenueDeltaPct} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StoreCards({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminAnalyticsQuery;
}) {
  const money = useMoney(market);
  const { data, isPending, isError } = useAnalyticsStores(market, query);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[0.9375rem] font-semibold text-foreground">Stores</h3>
        <Link
          href="/superadmin/stores"
          className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-primary hover:underline"
        >
          Store-wise analysis
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {isPending ? (
        <StoresGridShimmer />
      ) : isError || !data ? (
        <PageStatusPanel
          title="Couldn't load stores"
          description="Please try again in a moment."
        />
      ) : data.stores.length === 0 ? (
        <EmptyHint>No stores yet.</EmptyHint>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.stores.map((store) => (
            <Link
              key={store.outletId}
              href={`/superadmin/stores/${store.outletId}`}
              className="group rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] transition-shadow hover:shadow-[0_4px_16px_0_rgba(31,31,31,0.1)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {store.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {store.location ?? "—"}
                  </p>
                </div>
                <StoreStatusBadge status={store.status} />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3">
                <CardStat label="Orders" value={store.orders.toLocaleString()} />
                <CardStat
                  label="Revenue"
                  value={money(store.revenueMinor, store.currencyCode)}
                />
                <CardStat
                  label="Rating"
                  value={store.rating == null ? "—" : store.rating.toFixed(1)}
                />
              </dl>
              <span className="mt-4 inline-flex items-center gap-1 text-[0.75rem] font-semibold text-primary group-hover:underline">
                View analysis
                <ArrowRight className="size-3.5" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function CardStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-semibold text-foreground">
        {value}
      </dd>
    </div>
  );
}

function DeltaPct({ value }: { value: number | null }) {
  if (value == null) return <span className="text-muted-foreground">—</span>;
  if (value === 0) return <span className="text-muted-foreground">0%</span>;
  const positive = value > 0;
  return (
    <span className={positive ? "text-success" : "text-destructive"}>
      {positive ? "+" : ""}
      {value}%
    </span>
  );
}

function RevenueByRestaurantShimmer() {
  return (
    <ShimmerStack
      className="space-y-4"
      rows={4}
      renderRow={() => (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <Shimmer className="h-4 w-32" />
            <Shimmer className="h-4 w-40" />
          </div>
          <Shimmer className="h-2 w-full rounded-full" />
        </div>
      )}
    />
  );
}

function OrdersByKitchenShimmer() {
  return (
    <ShimmerStack
      className="space-y-4"
      rows={4}
      renderRow={() => (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <Shimmer className="h-4 w-28" />
            <Shimmer className="h-4 w-36" />
          </div>
          <Shimmer className="h-2 w-full rounded-full" />
        </div>
      )}
    />
  );
}

function BrandPerformanceTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-x-auto"
      rows={4}
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Brand</TableHead>
            <TableHead className="text-right">Orders</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead className="text-right">Avg Order</TableHead>
            <TableHead>Top Outlet</TableHead>
            <TableHead className="text-right">Rating</TableHead>
            <TableHead className="text-right">vs Prev</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-28" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-10" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-16" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-32" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-10" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-12" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Brand</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Avg Order</TableHead>
                <TableHead>Top Outlet</TableHead>
                <TableHead className="text-right">Rating</TableHead>
                <TableHead className="text-right">vs Prev</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-28" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-10" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-16" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-32" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-10" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-12" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      }
    />
  );
}

function AnalyticsKpiCardsShimmer() {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      aria-hidden
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-5"
        >
          <div className="flex items-center justify-between">
            <Shimmer className="h-3 w-24" />
            <Shimmer className="size-4 rounded-md" />
          </div>
          <Shimmer className="mt-2 h-8 w-28" />
          {index === 0 || index === 2 || index === 3 ? (
            <Shimmer className="mt-3 h-3 w-32" />
          ) : null}
        </div>
      ))}
    </div>
  );
}

function StoresGridShimmer() {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      aria-hidden
    >
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className="rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <Shimmer className="h-4 w-32" />
              <Shimmer className="h-3 w-24" />
            </div>
            <Shimmer className="h-5 w-16 rounded-full" />
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3">
            {Array.from({ length: 3 }, (_, statIndex) => (
              <div key={statIndex} className="space-y-1">
                <Shimmer className="h-3 w-12" />
                <Shimmer className="h-4 w-16" />
              </div>
            ))}
          </dl>
          <Shimmer className="mt-4 h-3 w-24" />
        </div>
      ))}
    </div>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
