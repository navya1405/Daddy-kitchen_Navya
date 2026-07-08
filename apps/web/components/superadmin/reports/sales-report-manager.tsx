"use client";

import { useMemo, useState } from "react";
import type { ComponentType } from "react";
import {
  CalendarClock,
  Download,
  Gift,
  ShoppingBag,
  Smile,
  TrendingUp,
} from "lucide-react";

import type { Market, SuperAdminSalesReportQuery } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import {
  InfoTooltip,
  NPS_TOOLTIP,
} from "@/components/superadmin/analytics/info-tooltip";
import {
  isReportRangeReady,
  reportQueryFromState,
  ReportsDateRangeControl,
  type ReportRangeState,
} from "@/components/superadmin/reports/reports-date-range-control";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Button } from "@/components/ui/button";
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
  useSalesReportByBrand,
  useSalesReportFeedbackByBrand,
  useSalesReportKpis,
  useSalesReportPreorderSummary,
  useSalesReportStorePerformance,
  useSalesReportTopItems,
} from "@/hooks/superadmin/reports/use-reports";
import { exportSalesReport } from "@/services/superadmin/reports.service";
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

export function SalesReportManager({ market }: Props) {
  const [rangeState, setRangeState] = useState<ReportRangeState>({
    range: "month",
    from: "",
    to: "",
  });
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const query: SuperAdminSalesReportQuery = useMemo(
    () => reportQueryFromState(rangeState),
    [rangeState],
  );
  const rangeReady = isReportRangeReady(rangeState);

  async function handleExport() {
    setIsExporting(true);
    setExportError(null);
    try {
      const blob = await exportSalesReport(query);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "superadmin-sales-report.csv";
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
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">
            Sales Report
          </h2>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">
            All outlets · {COUNTRY_LABEL[market]} · Single currency
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ReportsDateRangeControl value={rangeState} onChange={setRangeState} />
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
      </section>

      {exportError ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {exportError}
        </div>
      ) : null}

      <KpiCards market={market} query={query} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ByBrand market={market} query={query} />
        <StorePerformance market={market} query={query} />
      </div>
      <TopItems market={market} query={query} />
      <div className="grid gap-6 lg:grid-cols-2">
        <FeedbackByBrand market={market} query={query} />
        <PreorderSummary market={market} query={query} />
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- KPIs */

function KpiCards({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminSalesReportQuery;
}) {
  const money = useMoney(market);
  const { data, isPending, isError, error } = useSalesReportKpis(market, query);

  if (isPending) {
    return <SalesKpiCardsShimmer />;
  }

  if (isError || !data) {
    return (
      <PageStatusPanel
        title="Couldn't load sales KPIs"
        description={error?.message ?? "Please try again in a moment."}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <KpiCard
        icon={TrendingUp}
        label="Total Revenue"
        value={money(data.revenueMinor, data.currencyCode)}
      />
      <KpiCard
        icon={ShoppingBag}
        label="Total Orders"
        value={data.totalOrders.toLocaleString()}
      />
      <KpiCard
        icon={TrendingUp}
        label="Avg Order Value"
        value={money(data.avgOrderMinor, data.currencyCode)}
      />
      <KpiCard
        icon={Gift}
        label="Gift Card Revenue"
        value={money(data.giftCardRevenueMinor, data.currencyCode)}
        footer="Cards purchased in period"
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

/* ----------------------------------------------------------------- By brand */

function ByBrand({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminSalesReportQuery;
}) {
  const money = useMoney(market);
  const { data, isPending, isError } = useSalesReportByBrand(market, query);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Sales by Brand</CardTitle>
        <p className="text-xs text-muted-foreground">
          Revenue across all outlets, ranked.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {isPending ? (
          <SalesByBrandShimmer />
        ) : isError || !data ? (
          <p className="text-sm text-destructive">
            Couldn&apos;t load brand sales.
          </p>
        ) : data.brands.length === 0 ? (
          <EmptyHint>No revenue in this period.</EmptyHint>
        ) : (
          data.brands.map((brand) => (
            <div key={brand.brandId} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">
                  {brand.brandName}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {money(brand.revenueMinor, data.currencyCode)} ·{" "}
                  {brand.orders.toLocaleString()} orders · {brand.percentOfTotal}%
                </span>
              </div>
              <Progress value={brand.percentOfTotal} className="h-2" />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------- Store performance */

function StorePerformance({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminSalesReportQuery;
}) {
  const money = useMoney(market);
  const { data, isPending, isError } = useSalesReportStorePerformance(
    market,
    query,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Store Performance</CardTitle>
        <p className="text-xs text-muted-foreground">
          All active outlets by revenue.
        </p>
      </CardHeader>
      <CardContent className="p-0">
        {isPending ? (
          <StorePerformanceTableShimmer />
        ) : isError || !data ? (
          <p className="p-6 text-sm text-destructive">
            Couldn&apos;t load store performance.
          </p>
        ) : data.stores.length === 0 ? (
          <div className="p-6">
            <EmptyHint>No active stores yet.</EmptyHint>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Store</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Rating</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.stores.map((store) => (
                  <TableRow key={store.outletId}>
                    <TableCell>
                      <span className="font-medium text-foreground">
                        {store.name}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {store.location ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {money(store.revenueMinor, data.currencyCode)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {store.orders.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {store.rating == null ? "—" : store.rating.toFixed(1)}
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

/* --------------------------------------------------------------- Top items */

function TopItems({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminSalesReportQuery;
}) {
  const money = useMoney(market);
  const { data, isPending, isError } = useSalesReportTopItems(market, query);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Top Items</CardTitle>
        <p className="text-xs text-muted-foreground">
          Best-selling items across all outlets, by revenue.
        </p>
      </CardHeader>
      <CardContent className="p-0">
        {isPending ? (
          <TopItemsTableShimmer />
        ) : isError || !data ? (
          <p className="p-6 text-sm text-destructive">
            Couldn&apos;t load top items.
          </p>
        ) : data.items.length === 0 ? (
          <div className="p-6">
            <EmptyHint>No item sales in this period.</EmptyHint>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-right">#</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Brand</TableHead>
                  <TableHead>Outlet</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Rating</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={`${item.outletId}-${item.menuItemId ?? item.itemName}`}>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {item.rank}
                    </TableCell>
                    <TableCell className="font-medium text-foreground">
                      {item.itemName}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {item.brandName}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {item.outletName}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {item.orders.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {money(item.revenueMinor, data.currencyCode)}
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
  );
}

/* ------------------------------------------------------- Feedback by brand */

function FeedbackByBrand({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminSalesReportQuery;
}) {
  const { data, isPending, isError } = useSalesReportFeedbackByBrand(
    market,
    query,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Feedback by Brand</CardTitle>
        <p className="text-xs text-muted-foreground">
          Ratings and the latest complaint per brand.
        </p>
      </CardHeader>
      <CardContent className="p-0">
        {isPending ? (
          <FeedbackByBrandTableShimmer />
        ) : isError || !data ? (
          <p className="p-6 text-sm text-destructive">
            Couldn&apos;t load feedback.
          </p>
        ) : data.brands.length === 0 ? (
          <div className="p-6">
            <EmptyHint>No feedback in this period.</EmptyHint>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Brand</TableHead>
                  <TableHead className="text-right">Rating</TableHead>
                  <TableHead className="text-right">Reviews</TableHead>
                  <TableHead className="text-right">% Positive</TableHead>
                  <TableHead>Top Complaint</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.brands.map((brand) => (
                  <TableRow key={brand.brandId}>
                    <TableCell className="font-medium text-foreground">
                      {brand.brandName}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {brand.averageRating == null
                        ? "—"
                        : brand.averageRating.toFixed(1)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {brand.reviewCount.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {brand.percentPositive}%
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground">
                      {brand.topComplaint ?? "—"}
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

/* -------------------------------------------------------- Pre-order summary */

function PreorderSummary({
  market,
  query,
}: {
  market: Market;
  query: SuperAdminSalesReportQuery;
}) {
  const money = useMoney(market);
  const { data, isPending, isError } = useSalesReportPreorderSummary(
    market,
    query,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Pre-Order Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {isPending ? (
          <PreorderSummaryShimmer />
        ) : isError || !data ? (
          <p className="text-sm text-destructive">
            Couldn&apos;t load pre-order summary.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Metric
                icon={CalendarClock}
                label="Total Pre-Orders"
                value={data.totalPreOrders.toLocaleString()}
              />
              <Metric
                icon={TrendingUp}
                label="Pre-Order Revenue"
                value={money(data.preOrderRevenueMinor, data.currencyCode)}
              />
            </div>

            <BreakdownBars
              title="By Payment Mode"
              rows={data.modeBreakdown}
            />
            <BreakdownBars title="By Status" rows={data.statusBreakdown} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border border-border p-3">
      <p className="flex items-center gap-1 text-[0.6875rem] font-medium text-muted-foreground">
        <Icon className="size-3.5 text-primary" />
        {label}
      </p>
      <p className="mt-1 text-lg font-bold text-foreground">{value}</p>
    </div>
  );
}

function BreakdownBars({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ key: string; label: string; count: number; percent: number }>;
}) {
  return (
    <div className="space-y-3">
      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {title}
      </p>
      {rows.map((row) => (
        <div key={row.key} className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-foreground">{row.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {row.count.toLocaleString()} · {row.percent}%
            </span>
          </div>
          <Progress value={row.percent} className="h-2" />
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------- Primitives */

function SalesByBrandShimmer() {
  return (
    <ShimmerStack
      className="space-y-4"
      rows={4}
      renderRow={() => (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <Shimmer className="h-4 w-28" />
            <Shimmer className="h-4 w-48" />
          </div>
          <Shimmer className="h-2 w-full rounded-full" />
        </div>
      )}
    />
  );
}

function StorePerformanceTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-x-auto"
      rows={4}
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Store</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead className="text-right">Orders</TableHead>
            <TableHead className="text-right">Rating</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-32" />
            <Shimmer className="mt-1 h-3 w-24" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-16" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-10" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-10" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Store</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Rating</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-32" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-16" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-10" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-10" />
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

function TopItemsTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-x-auto"
      rows={4}
      header={
        <TableHeader>
          <TableRow>
            <TableHead className="w-12 text-right">#</TableHead>
            <TableHead>Item</TableHead>
            <TableHead>Brand</TableHead>
            <TableHead>Outlet</TableHead>
            <TableHead className="text-right">Orders</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead className="text-right">Rating</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-6" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-36" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-24" />
          </TableCell>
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
            <Shimmer className="ml-auto h-4 w-10" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">#</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead>Outlet</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Rating</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-6" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-36" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-24" />
                  </TableCell>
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
                    <Shimmer className="ml-auto h-4 w-10" />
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

function FeedbackByBrandTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-x-auto"
      rows={4}
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Brand</TableHead>
            <TableHead className="text-right">Rating</TableHead>
            <TableHead className="text-right">Reviews</TableHead>
            <TableHead className="text-right">% Positive</TableHead>
            <TableHead>Top Complaint</TableHead>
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
            <Shimmer className="ml-auto h-4 w-10" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-12" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-40" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Brand</TableHead>
                <TableHead className="text-right">Rating</TableHead>
                <TableHead className="text-right">Reviews</TableHead>
                <TableHead className="text-right">% Positive</TableHead>
                <TableHead>Top Complaint</TableHead>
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
                    <Shimmer className="ml-auto h-4 w-10" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-12" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-40" />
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

function PreorderSummaryShimmer() {
  return (
    <div className="space-y-5" aria-hidden>
      <div className="grid grid-cols-2 gap-4">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className="rounded-md border border-border p-3">
            <Shimmer className="h-3 w-28" />
            <Shimmer className="mt-2 h-6 w-20" />
          </div>
        ))}
      </div>
      {Array.from({ length: 2 }, (_, section) => (
        <div key={section} className="space-y-3">
          <Shimmer className="h-3 w-32" />
          {Array.from({ length: 3 }, (_, row) => (
            <div key={row} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <Shimmer className="h-4 w-24" />
                <Shimmer className="h-4 w-28" />
              </div>
              <Shimmer className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function SalesKpiCardsShimmer() {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
      aria-hidden
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-5"
        >
          <div className="flex items-center justify-between">
            <Shimmer className="h-3 w-24" />
            <Shimmer className="size-4 rounded-md" />
          </div>
          <Shimmer className="mt-2 h-8 w-28" />
          {index === 3 || index === 4 ? (
            <Shimmer className="mt-3 h-3 w-32" />
          ) : null}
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
