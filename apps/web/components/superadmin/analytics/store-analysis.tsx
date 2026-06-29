"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Download, Star } from "lucide-react";

import type {
  Market,
  SuperAdminAnalyticsQuery,
  SuperAdminAnalyticsStoreDetailDto,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import {
  AnalyticsDateRangeControl,
  analyticsQueryFromState,
  isAnalyticsRangeReady,
  type AnalyticsRangeState,
} from "@/components/superadmin/analytics/analytics-date-range-control";
import {
  InfoTooltip,
  NPS_TOOLTIP,
} from "@/components/superadmin/analytics/info-tooltip";
import { RevenueBreakdown } from "@/components/superadmin/analytics/revenue-breakdown";
import { StoreStatusBadge } from "@/components/superadmin/analytics/store-status-badge";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAnalyticsStoreDetail } from "@/hooks/superadmin/analytics/use-analytics";
import { exportAnalyticsStore } from "@/services/superadmin/analytics.service";
import { formatMoney } from "@/lib/money";

type Props = { market: Market; outletId: string };

export function StoreAnalysis({ market, outletId }: Props) {
  const { locale } = marketDefaults[market];
  const money = (amountMinor: number, currencyCode: string) =>
    formatMoney(amountMinor, currencyCode, locale);

  const [rangeState, setRangeState] = useState<AnalyticsRangeState>({
    range: "30d",
    from: "",
    to: "",
  });
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const query: SuperAdminAnalyticsQuery = useMemo(
    () => analyticsQueryFromState(rangeState),
    [rangeState],
  );
  const rangeReady = isAnalyticsRangeReady(rangeState);

  const { data, isPending, isError, error } = useAnalyticsStoreDetail(
    market,
    outletId,
    query,
  );

  async function handleExport() {
    setIsExporting(true);
    setExportError(null);
    try {
      const blob = await exportAnalyticsStore(outletId, query);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `store-${outletId}-analytics.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setExportError(caught instanceof Error ? caught.message : "Export failed.");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/superadmin/stores"
          className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="size-3.5" />
          All stores
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <AnalyticsDateRangeControl
            value={rangeState}
            onChange={setRangeState}
          />
          <Button
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={handleExport}
            disabled={isExporting || !rangeReady}
          >
            <Download className="size-3.5" />
            {isExporting ? "Exporting…" : "Export CSV"}
          </Button>
        </div>
      </div>

      {exportError ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {exportError}
        </div>
      ) : null}

      {isPending ? (
        <StoreSkeleton />
      ) : isError || !data ? (
        <PageStatusPanel
          title="Couldn't load this store"
          description={error?.message ?? "Please try again in a moment."}
        />
      ) : (
        <StoreDetail data={data} money={money} />
      )}
    </div>
  );
}

function StoreDetail({
  data,
  money,
}: {
  data: SuperAdminAnalyticsStoreDetailDto;
  money: (amountMinor: number, currencyCode: string) => string;
}) {
  const { outlet, kpis } = data;
  const currency = outlet.currencyCode;
  const totalCustomers = kpis.newCustomers + kpis.repeatCustomers;

  return (
    <div className="space-y-6">
      {/* HERO */}
      <section className="overflow-hidden rounded-lg bg-primary p-5 text-white shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">{outlet.name}</h2>
            <p className="mt-1 text-[0.8125rem] text-white/80">
              {outlet.location ?? "—"} · {data.resolvedRange.from} →{" "}
              {data.resolvedRange.to}
            </p>
          </div>
          <StoreStatusBadge status={outlet.status} />
        </div>
      </section>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Revenue"
          value={money(kpis.revenueMinor, currency)}
          footer={
            <RevenueBreakdown
              itemsMinor={kpis.itemsRevenueMinor}
              additionalChargesMinor={kpis.additionalChargesMinor}
              format={(amountMinor) => money(amountMinor, currency)}
            />
          }
        />
        <KpiCard label="Orders" value={kpis.totalOrders.toLocaleString()} />
        <KpiCard label="Avg Order" value={money(kpis.avgOrderMinor, currency)} />
        <KpiCard
          label="NPS"
          info={<InfoTooltip text={NPS_TOOLTIP} label="What is NPS?" />}
          value={kpis.nps == null ? "—" : kpis.nps.toString()}
          footer={`${kpis.reviewCount.toLocaleString()} reviews`}
        />
        <KpiCard
          label="New Customers"
          value={kpis.newCustomers.toLocaleString()}
          footer={
            totalCustomers > 0
              ? `${Math.round((kpis.newCustomers / totalCustomers) * 100)}% of customers`
              : undefined
          }
        />
        <KpiCard
          label="Repeat Customers"
          value={kpis.repeatCustomers.toLocaleString()}
          footer={
            totalCustomers > 0
              ? `${Math.round((kpis.repeatCustomers / totalCustomers) * 100)}% of customers`
              : undefined
          }
        />
        <KpiCard
          label="Avg Rating"
          value={kpis.rating == null ? "—" : `${kpis.rating.toFixed(1)} / 5`}
        />
        <KpiCard label="Reviews" value={kpis.reviewCount.toLocaleString()} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* KITCHEN REVENUE BREAKDOWN */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kitchen Revenue Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.kitchenRevenue.length === 0 ? (
              <EmptyHint>No kitchen revenue in this period.</EmptyHint>
            ) : (
              data.kitchenRevenue.map((kitchen) => (
                <div key={kitchen.brandId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {kitchen.brandName}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {money(kitchen.revenueMinor, currency)} ·{" "}
                      {kitchen.percentOfTotal}%
                    </span>
                  </div>
                  <Progress value={kitchen.percentOfTotal} className="h-2" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* FULFILMENT MIX */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Fulfilment Mix</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {kpis.totalOrders === 0 ? (
              <EmptyHint>No orders in this period.</EmptyHint>
            ) : (
              data.fulfilmentMix.map((row) => (
                <div key={row.type} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {row.label}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {row.orders.toLocaleString()} · {row.percentOfTotal}%
                    </span>
                  </div>
                  <Progress value={row.percentOfTotal} className="h-2" />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* CUSTOMER SATISFACTION + NPS HISTOGRAM */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer Satisfaction</CardTitle>
            <p className="text-xs text-muted-foreground">
              {kpis.rating == null
                ? "No reviews in this period."
                : `${kpis.rating.toFixed(1)} ★ across ${kpis.reviewCount.toLocaleString()} reviews`}
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.ratingHistogram
              .slice()
              .reverse()
              .map((bucket) => {
                const pct =
                  kpis.reviewCount > 0
                    ? Math.round((bucket.count / kpis.reviewCount) * 100)
                    : 0;
                return (
                  <div key={bucket.rating} className="flex items-center gap-3">
                    <span className="inline-flex w-10 shrink-0 items-center gap-1 text-xs font-semibold text-foreground">
                      {bucket.rating}
                      <Star className="size-3 fill-warning text-warning" />
                    </span>
                    <Progress value={pct} className="h-2 flex-1" />
                    <span className="w-12 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                      {bucket.count}
                    </span>
                  </div>
                );
              })}
          </CardContent>
        </Card>

        {/* KITCHEN RATINGS (Δ vs last period) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kitchen Ratings</CardTitle>
            <p className="text-xs text-muted-foreground">
              Average rating per brand, with change vs the prior period.
            </p>
          </CardHeader>
          <CardContent className="p-0">
            {data.kitchenRatings.length === 0 ? (
              <div className="p-6">
                <EmptyHint>No kitchen reviews in this period.</EmptyHint>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kitchen</TableHead>
                    <TableHead className="text-right">Rating</TableHead>
                    <TableHead className="text-right">Reviews</TableHead>
                    <TableHead className="text-right">Δ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.kitchenRatings.map((row) => (
                    <TableRow key={row.brandId}>
                      <TableCell className="font-medium text-foreground">
                        {row.brandName}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.averageRating == null
                          ? "—"
                          : row.averageRating.toFixed(1)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.reviewCount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        <RatingDelta value={row.deltaVsLastPeriod} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* TOP SOLD ITEMS */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Top Sold Items</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {data.topItems.length === 0 ? (
            <div className="p-6">
              <EmptyHint>No items sold in this period.</EmptyHint>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Brand</TableHead>
                    <TableHead className="text-right">Orders</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Rating</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.topItems.slice(0, 20).map((item) => (
                    <TableRow
                      key={item.menuItemId ?? `${item.brandName}:${item.itemName}`}
                    >
                      <TableCell className="font-medium text-foreground">
                        {item.itemName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {item.brandName}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {item.orders.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {item.quantity.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {money(item.revenueMinor, currency)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {item.averageRating == null
                          ? "—"
                          : item.averageRating.toFixed(1)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 6-MONTH TREND */}
      <TrendChart data={data} money={money} />
    </div>
  );
}

function TrendChart({
  data,
  money,
}: {
  data: SuperAdminAnalyticsStoreDetailDto;
  money: (amountMinor: number, currencyCode: string) => string;
}) {
  const currency = data.outlet.currencyCode;
  const max = Math.max(...data.trend.map((point) => point.amountMinor), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Revenue Trend — Last 6 Months</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid h-64 grid-cols-3 items-end gap-3 sm:grid-cols-6 sm:gap-4">
          {data.trend.map((point) => (
            <div
              key={point.month}
              className="flex h-full flex-col items-center justify-end"
            >
              <span className="mb-1 text-[0.625rem] font-semibold text-foreground sm:text-[0.6875rem]">
                {money(point.amountMinor, currency)}
              </span>
              <div
                className={
                  point.isCurrent
                    ? "w-full max-w-10 rounded bg-primary sm:max-w-none"
                    : "w-full max-w-10 rounded bg-surface-warm sm:max-w-none"
                }
                style={{
                  height: `${Math.max((point.amountMinor / max) * 100, 2)}%`,
                }}
              />
              <span className="mt-2 text-[0.625rem] text-muted-foreground sm:text-[0.6875rem]">
                {point.label}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function KpiCard({
  label,
  value,
  footer,
  info,
}: {
  label: string;
  value: string;
  footer?: React.ReactNode;
  info?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-5">
      <p className="flex items-center gap-1 text-[0.6875rem] font-medium text-muted-foreground">
        {label}
        {info}
      </p>
      <p className="mt-2 truncate text-xl font-bold leading-none text-foreground sm:text-2xl">
        {value}
      </p>
      {footer ? (
        <div className="mt-3 text-[0.6875rem] text-muted-foreground">{footer}</div>
      ) : null}
    </div>
  );
}

function RatingDelta({ value }: { value: number | null }) {
  if (value == null) return <span className="text-muted-foreground">—</span>;
  if (value === 0) return <span className="text-muted-foreground">0.0</span>;
  const positive = value > 0;
  return (
    <span className={positive ? "text-success" : "text-destructive"}>
      {positive ? "+" : ""}
      {value.toFixed(1)}
    </span>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

function StoreSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-24 w-full rounded-lg" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-[100px] rounded-lg" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    </div>
  );
}
