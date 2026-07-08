"use client";

import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  ClipboardList,
  MessageSquare,
  Minus,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";

import { marketDefaults, type Market } from "@repo/shared";

import { PreOrderDashboardWidget } from "@/components/admin/preorder/preorder-dashboard-widget";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAdminDashboardKitchenActivity,
  useAdminDashboardSummary,
} from "@/hooks/admin/dashboard/use-dashboard";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type AdminDashboardProps = {
  market: Market;
};

const KITCHEN_STATUS_LABELS: Record<string, string> = {
  open: "Open",
  closed: "Closed",
  pre_order_only: "Pre-Order Only",
};

export function AdminDashboard({ market }: AdminDashboardProps) {
  const currency = marketDefaults[market].currency;
  const locale = marketDefaults[market].locale;

  const summaryQuery = useAdminDashboardSummary(market);
  const kitchenQuery = useAdminDashboardKitchenActivity(market);

  const summary = summaryQuery.data;
  const isRefreshing = summaryQuery.isFetching || kitchenQuery.isFetching;

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Admin Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Live operational snapshot for your outlet.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => {
            void summaryQuery.refetch();
            void kitchenQuery.refetch();
          }}
          disabled={isRefreshing}
        >
          <RefreshCw className={cn("size-3.5", isRefreshing && "animate-spin")} />
          Refresh
        </Button>
      </header>

      {/* KPI CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={ClipboardList}
          label="Live Orders"
          href="/admin/orders"
          isLoading={summaryQuery.isPending}
          isError={summaryQuery.isError}
          value={summary ? summary.liveOrders.count.toString() : "—"}
          footer={
            summary ? (
              <TrendPill
                direction={summary.liveOrders.trend.direction}
                percent={summary.liveOrders.trend.percent}
              />
            ) : null
          }
        />
        <KpiCard
          icon={TrendingUp}
          label="Today's Revenue"
          isLoading={summaryQuery.isPending}
          isError={summaryQuery.isError}
          value={
            summary
              ? formatMoney(summary.todaysRevenueMinor, currency, locale)
              : "—"
          }
          footer={
            summary ? (
              <div className="space-y-0.5 text-xs text-muted-foreground">
                <div className="flex items-center justify-between">
                  <span>Items</span>
                  <span className="tabular-nums">
                    {formatMoney(
                      summary.todaysItemsRevenueMinor,
                      currency,
                      locale,
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Charges &amp; fees</span>
                  <span className="tabular-nums">
                    {formatMoney(
                      summary.todaysAdditionalChargesMinor,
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
          icon={Users}
          label="Active Staff"
          isLoading={summaryQuery.isPending}
          isError={summaryQuery.isError}
          value={
            summary
              ? `${summary.activeStaff.current} / ${summary.activeStaff.total}`
              : "—"
          }
          footer={
            summary ? (
              <span className="text-xs text-muted-foreground">
                Active vs. total assigned
              </span>
            ) : null
          }
        />
        <KpiCard
          icon={MessageSquare}
          label="Feedback Pending"
          href="/admin/feedback"
          isLoading={summaryQuery.isPending}
          isError={summaryQuery.isError}
          value={summary ? summary.feedbackPending.toString() : "—"}
        />
      </div>

      {/* KITCHEN ACTIVITY */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Kitchen Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {kitchenQuery.isPending ? (
            <KitchenActivityTableShimmer />
          ) : kitchenQuery.isError ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              Couldn&apos;t load kitchen activity.
            </div>
          ) : !kitchenQuery.data || kitchenQuery.data.kitchens.length === 0 ? (
            <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No kitchens configured for this outlet yet.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kitchen</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Avg Prep</TableHead>
                  <TableHead className="text-right">Staff</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {kitchenQuery.data.kitchens.map((row) => (
                  <TableRow key={row.kitchenId}>
                    <TableCell className="font-medium text-foreground">
                      {row.brandName}
                    </TableCell>
                    <TableCell className="text-right">{row.orders}</TableCell>
                    <TableCell className="text-right">
                      {formatMoney(row.revenueMinor, currency, locale)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={row.status === "open" ? "default" : "secondary"}
                      >
                        {KITCHEN_STATUS_LABELS[row.status] ?? row.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {row.avgPrepTimeMinutes == null
                        ? "—"
                        : `${row.avgPrepTimeMinutes} min`}
                    </TableCell>
                    <TableCell className="text-right">{row.staffCount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <PreOrderDashboardWidget market={market} />
    </section>
  );
}

type KpiCardProps = {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  href?: string;
  footer?: ReactNode;
  isLoading: boolean;
  isError: boolean;
};

function KpiCard({
  icon: Icon,
  label,
  value,
  href,
  footer,
  isLoading,
  isError,
}: KpiCardProps) {
  const body = (
    <Card
      className={cn(
        "h-full transition-shadow",
        href && "hover:border-primary/40 hover:shadow-md",
      )}
    >
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <Icon className="size-4 text-primary" />
        </div>
        {isLoading ? (
          <Skeleton className="h-8 w-24" />
        ) : isError ? (
          <p className="text-sm text-destructive">Unavailable</p>
        ) : (
          <p className="text-2xl font-semibold text-foreground">{value}</p>
        )}
        {!isLoading && !isError && footer ? footer : null}
      </CardContent>
    </Card>
  );

  if (!href) return body;

  return (
    <Link href={href} className="block focus-visible:outline-none">
      {body}
    </Link>
  );
}

function TrendPill({
  direction,
  percent,
}: {
  direction: "up" | "down" | "flat";
  percent: number | null;
}) {
  const Icon =
    direction === "up"
      ? ArrowUpRight
      : direction === "down"
        ? ArrowDownRight
        : Minus;
  const tone =
    direction === "up"
      ? "text-emerald-600"
      : direction === "down"
        ? "text-destructive"
        : "text-muted-foreground";

  const label =
    percent == null
      ? "No prior day"
      : `${percent > 0 ? "+" : ""}${percent}% vs yesterday`;

  return (
    <span className={cn("flex items-center gap-1 text-xs font-medium", tone)}>
      <Icon className="size-3.5" />
      {label}
    </span>
  );
}

function KitchenActivityTableShimmer() {
  return (
    <ShimmerTable
      className=""
      rows={4}
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Kitchen</TableHead>
            <TableHead className="text-right">Orders</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Avg Prep</TableHead>
            <TableHead className="text-right">Staff</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-28" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-8" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-16 rounded-full" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-14" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-8" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kitchen</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Avg Prep</TableHead>
                <TableHead className="text-right">Staff</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-28" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-8" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-14" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-8" />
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
