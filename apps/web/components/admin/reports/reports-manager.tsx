"use client";

import { useMemo, useState } from "react";
import {
  Download,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Star,
  TrendingUp,
  Trophy,
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";

import type {
  AdminReportSalesQuery,
  AdminReportTopItemsQuery,
  AdminReportTopItemsSort,
  Market,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { FeedbackItemDetailDialog } from "@/components/admin/feedback/feedback-item-detail-dialog";
import {
  ReportDateRangeControl,
  type ReportRangeState,
} from "@/components/admin/reports/report-date-range-control";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useAdminReportByBrand,
  useAdminReportItemFeedback,
  useAdminReportSummary,
  useAdminReportTopItems,
} from "@/hooks/admin/reports/use-reports";
import { exportAdminReport } from "@/services/admin/reports.service";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type ReportsManagerProps = {
  market: Market;
};

const SORT_TABS: Array<{ label: string; value: AdminReportTopItemsSort }> = [
  { label: "Revenue", value: "revenue" },
  { label: "Orders", value: "orders" },
  { label: "Rating", value: "rating" },
];

const ALL_BRANDS = "all";

export function ReportsManager({ market }: ReportsManagerProps) {
  const currency = marketDefaults[market].currency;
  const locale = marketDefaults[market].locale;

  const [rangeState, setRangeState] = useState<ReportRangeState>({
    range: "today",
    from: "",
    to: "",
  });
  const [sort, setSort] = useState<AdminReportTopItemsSort>("revenue");
  const [brandFilter, setBrandFilter] = useState<string>(ALL_BRANDS);
  const [feedbackItemId, setFeedbackItemId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // A custom range only becomes a live query once both bounds are filled in;
  // until then we keep showing the previous range's data.
  const isCustomReady =
    rangeState.range !== "custom" ||
    Boolean(rangeState.from && rangeState.to);

  const salesQuery: AdminReportSalesQuery = useMemo(
    () => ({
      range: rangeState.range,
      ...(rangeState.range === "custom"
        ? { from: rangeState.from, to: rangeState.to }
        : {}),
    }),
    [rangeState],
  );

  const topItemsQuery: AdminReportTopItemsQuery = useMemo(
    () => ({
      ...salesQuery,
      sort,
      ...(brandFilter !== ALL_BRANDS ? { brandId: brandFilter } : {}),
    }),
    [salesQuery, sort, brandFilter],
  );

  const summary = useAdminReportSummary(market, salesQuery);
  const topItems = useAdminReportTopItems(market, topItemsQuery);
  const byBrand = useAdminReportByBrand(market, salesQuery);
  const itemFeedback = useAdminReportItemFeedback(market, salesQuery);

  const isRefreshing =
    summary.isFetching ||
    topItems.isFetching ||
    byBrand.isFetching ||
    itemFeedback.isFetching;

  const brandOptions = byBrand.data?.brands ?? [];

  function refetchAll() {
    void summary.refetch();
    void topItems.refetch();
    void byBrand.refetch();
    void itemFeedback.refetch();
  }

  async function handleExport() {
    setIsExporting(true);
    setExportError(null);
    try {
      const blob = await exportAdminReport(salesQuery);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sales-report-export.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setIsExporting(false);
    }
  }

  const resolved = summary.data?.resolvedRange;

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Sales Report
          </h1>
          <p className="text-sm text-muted-foreground">
            {resolved
              ? `Showing ${resolved.from} → ${resolved.to} for your outlet.`
              : "Revenue, top items, and brand performance for your outlet."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={refetchAll}
            disabled={isRefreshing}
          >
            <RefreshCw
              className={cn("size-3.5", isRefreshing && "animate-spin")}
            />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={handleExport}
            disabled={isExporting || !isCustomReady}
          >
            <Download className="size-3.5" />
            {isExporting ? "Exporting…" : "Export CSV"}
          </Button>
        </div>
      </header>

      <ReportDateRangeControl value={rangeState} onChange={setRangeState} />

      {exportError ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {exportError}
        </div>
      ) : null}

      {/* KPI CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={TrendingUp}
          label="Total Revenue"
          isLoading={summary.isPending}
          isError={summary.isError}
          value={
            summary.data
              ? formatMoney(summary.data.totalRevenueMinor, currency, locale)
              : "—"
          }
          footer={
            summary.data ? (
              <div className="space-y-0.5 text-xs text-muted-foreground">
                <div className="flex items-center justify-between">
                  <span>Items</span>
                  <span className="tabular-nums">
                    {formatMoney(
                      summary.data.itemsRevenueMinor,
                      currency,
                      locale,
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Charges &amp; fees</span>
                  <span className="tabular-nums">
                    {formatMoney(
                      summary.data.additionalChargesMinor,
                      currency,
                      locale,
                    )}
                  </span>
                </div>
              </div>
            ) : null
          }
        />
        <KpiCard
          icon={ShoppingBag}
          label="Total Orders"
          isLoading={summary.isPending}
          isError={summary.isError}
          value={summary.data ? summary.data.totalOrders.toString() : "—"}
        />
        <KpiCard
          icon={Receipt}
          label="Avg Order Value"
          isLoading={summary.isPending}
          isError={summary.isError}
          value={
            summary.data
              ? formatMoney(summary.data.avgOrderValueMinor, currency, locale)
              : "—"
          }
        />
        <KpiCard
          icon={Trophy}
          label="Top Brand"
          isLoading={summary.isPending}
          isError={summary.isError}
          value={summary.data?.topBrand?.brandName ?? "—"}
          footer={
            summary.data?.topBrand ? (
              <span className="text-xs text-muted-foreground">
                {formatMoney(
                  summary.data.topBrand.revenueMinor,
                  currency,
                  locale,
                )}
              </span>
            ) : null
          }
        />
      </div>

      {/* TOP SOLD ITEMS */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <CardTitle className="text-base">Top Sold Items</CardTitle>
          <div className="flex items-center gap-2">
            <Select value={brandFilter} onValueChange={setBrandFilter}>
              <SelectTrigger size="sm" className="w-[160px]">
                <SelectValue placeholder="All brands" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_BRANDS}>All brands</SelectItem>
                {brandOptions.map((brand) => (
                  <SelectItem key={brand.brandId} value={brand.brandId}>
                    {brand.brandName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Tabs
              value={sort}
              onValueChange={(value) =>
                setSort(value as AdminReportTopItemsSort)
              }
            >
              <TabsList>
                {SORT_TABS.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {topItems.isPending ? (
            <TopSoldItemsTableShimmer />
          ) : topItems.isError ? (
            <div className="p-6 text-sm text-destructive">
              Couldn&apos;t load top items.
            </div>
          ) : !topItems.data || topItems.data.items.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No sales in this period.
            </div>
          ) : (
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
                {topItems.data.items.map((item) => (
                  <TableRow
                    key={item.menuItemId ?? `${item.brandId}:${item.itemName}`}
                    className={cn(item.menuItemId && "cursor-pointer")}
                    onClick={() =>
                      item.menuItemId && setFeedbackItemId(item.menuItemId)
                    }
                  >
                    <TableCell className="font-medium text-foreground">
                      {item.itemName}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {item.brandName}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {item.orders}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(item.revenueMinor, currency, locale)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {item.averageRating == null ? (
                        "—"
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Star className="size-3.5 fill-amber-400 text-amber-400" />
                          {item.averageRating.toFixed(1)}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* REVENUE BY BRAND */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue by Brand</CardTitle>
            <p className="text-xs text-muted-foreground">
              Item sales by brand — excludes delivery, tax &amp; other charges.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {byBrand.isPending ? (
              <RevenueByBrandShimmer />
            ) : byBrand.isError ? (
              <p className="text-sm text-destructive">
                Couldn&apos;t load brand revenue.
              </p>
            ) : !byBrand.data || byBrand.data.brands.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No brand revenue in this period.
              </p>
            ) : (
              byBrand.data.brands.map((brand) => (
                <div key={brand.brandId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {brand.brandName}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {formatMoney(brand.revenueMinor, currency, locale)} ·{" "}
                      {brand.percentOfTotal}%
                    </span>
                  </div>
                  <Progress value={brand.percentOfTotal} className="h-2" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* ITEM FEEDBACK OVERVIEW */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Item Feedback Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {itemFeedback.isPending ? (
              <ItemFeedbackOverviewShimmer />
            ) : itemFeedback.isError ? (
              <p className="text-sm text-destructive">
                Couldn&apos;t load item feedback.
              </p>
            ) : !itemFeedback.data || itemFeedback.data.items.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No item feedback in this period.
              </p>
            ) : (
              itemFeedback.data.items.map((item) => (
                <button
                  key={item.menuItemId}
                  type="button"
                  onClick={() => setFeedbackItemId(item.menuItemId)}
                  className="flex w-full items-start justify-between gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/40"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.itemName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.topSnippet ?? "No written reviews yet."}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="inline-flex items-center gap-1 text-sm tabular-nums">
                      <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      {item.averageRating?.toFixed(1) ?? "—"}
                    </span>
                    <Badge variant="outline" className="text-[0.625rem]">
                      {item.reviewCount} review
                      {item.reviewCount === 1 ? "" : "s"}
                    </Badge>
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <FeedbackItemDetailDialog
        market={market}
        menuItemId={feedbackItemId}
        onOpenChange={(open) => {
          if (!open) setFeedbackItemId(null);
        }}
      />
    </section>
  );
}

function TopSoldItemsTableShimmer() {
  return (
    <ShimmerTable
      className=""
      header={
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
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-36" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-24" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-10" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-10" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-16" />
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
                <TableHead>Item</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Rating</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-36" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-10" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-10" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-16" />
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

function RevenueByBrandShimmer() {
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

function ItemFeedbackOverviewShimmer() {
  return (
    <ShimmerStack
      className="space-y-3"
      rows={3}
      renderRow={() => (
        <div className="flex w-full items-start justify-between gap-3 rounded-lg border border-border bg-card p-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Shimmer className="h-4 w-40" />
            <Shimmer className="h-3 w-full max-w-sm" />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <Shimmer className="h-4 w-12" />
            <Shimmer className="h-5 w-16 rounded-full" />
          </div>
        </div>
      )}
    />
  );
}

type KpiCardProps = {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  footer?: ReactNode;
  isLoading: boolean;
  isError: boolean;
};

function KpiCard({
  icon: Icon,
  label,
  value,
  footer,
  isLoading,
  isError,
}: KpiCardProps) {
  return (
    <Card className="h-full">
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <Icon className="size-4 text-primary" />
        </div>
        {isLoading ? (
          <Shimmer className="h-8 w-24" />
        ) : isError ? (
          <p className="text-sm text-destructive">Unavailable</p>
        ) : (
          <p className="truncate text-2xl font-semibold text-foreground">
            {value}
          </p>
        )}
        {!isLoading && !isError && footer ? footer : null}
      </CardContent>
    </Card>
  );
}
