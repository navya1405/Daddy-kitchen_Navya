"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, Search } from "lucide-react";

import type {
  AdminOrderListQuery,
  AdminOrderStatus,
  AdminOrderStatusFilter,
  Market,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { OrderDetailSheet } from "@/components/admin/orders/order-detail-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminOrders } from "@/hooks/admin/orders/use-orders";
import { exportAdminOrders } from "@/services/admin/orders.service";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type OrdersManagerProps = {
  market: Market;
};

const STATUS_TABS: Array<{ label: string; value: AdminOrderStatusFilter }> = [
  { label: "All", value: "all" },
  { label: "Live", value: "live" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

const STATUS_LABELS: Record<AdminOrderStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  amended: "Amended",
  preparing: "Preparing",
  ready: "Ready",
  dispatched: "Dispatched",
  delivered: "Delivered",
  collected: "Collected",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const TERMINAL_STATUSES: AdminOrderStatus[] = [
  "delivered",
  "collected",
  "completed",
  "cancelled",
  "refunded",
];

const PAGE_SIZE = 20;

export function OrdersManager({ market }: OrdersManagerProps) {
  const currency = marketDefaults[market].currency;
  const locale = marketDefaults[market].locale;

  const [status, setStatus] = useState<AdminOrderStatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Debounce the free-text search so we don't requery on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query: AdminOrderListQuery = useMemo(
    () => ({
      status,
      page,
      pageSize: PAGE_SIZE,
      ...(search ? { search } : {}),
    }),
    [status, page, search],
  );

  const ordersQuery = useAdminOrders(market, query);
  const data = ordersQuery.data;
  const counts = data?.counts;

  async function handleExport() {
    setIsExporting(true);
    setExportError(null);
    try {
      const blob = await exportAdminOrders({
        status,
        ...(search ? { search } : {}),
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "orders-export.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : "Export failed.",
      );
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">Orders</h1>
          <p className="text-sm text-muted-foreground">
            Inspect, cancel, and assign delivery for your outlet&apos;s orders.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={() => void ordersQuery.refetch()}
            disabled={ordersQuery.isFetching}
          >
            <RefreshCw
              className={cn(
                "size-3.5",
                ordersQuery.isFetching && "animate-spin",
              )}
            />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={handleExport}
            disabled={isExporting}
          >
            <Download className="size-3.5" />
            {isExporting ? "Exporting…" : "Export CSV"}
          </Button>
        </div>
      </header>

      {exportError ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {exportError}
        </div>
      ) : null}

      <Tabs
        value={status}
        onValueChange={(value) => {
          setStatus(value as AdminOrderStatusFilter);
          setPage(1);
        }}
      >
        <TabsList>
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5">
              {tab.label}
              {counts ? (
                <span className="rounded-full bg-muted px-1.5 text-[0.6875rem] tabular-nums text-muted-foreground">
                  {counts[tab.value]}
                </span>
              ) : null}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search by reference, name, or phone"
          className="pl-9"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {ordersQuery.isPending ? (
            <OrdersTableShimmer />
          ) : ordersQuery.isError ? (
            <div className="p-6 text-sm text-destructive">
              Couldn&apos;t load orders. Please try again.
            </div>
          ) : !data || data.orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No orders match this filter.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead>Placed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.orders.map((order) => (
                  <TableRow
                    key={order.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(order.id)}
                  >
                    <TableCell>
                      <span className="font-medium text-foreground">
                        {order.displayReference}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
                        {order.brandNames.length > 0
                          ? ` · ${order.brandNames.join(", ")}`
                          : ""}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-foreground">
                        {order.customerName}
                      </span>
                      {order.customerPhone ? (
                        <span className="block text-xs text-muted-foreground">
                          {order.customerPhone}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <span className="capitalize">{order.fulfillmentType}</span>
                      {order.timing === "pre-order" ? (
                        <Badge variant="outline" className="ml-1">
                          Pre
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          TERMINAL_STATUSES.includes(order.status)
                            ? "secondary"
                            : "default"
                        }
                      >
                        {STATUS_LABELS[order.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(order.totalMinor, currency, locale)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {order.balanceDueMinor > 0
                        ? formatMoney(order.balanceDueMinor, currency, locale)
                        : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(order.placedAt).toLocaleString(locale)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {data && data.totalPages > 1 ? (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Page {data.page} of {data.totalPages} · {data.total} order
            {data.total === 1 ? "" : "s"}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={data.page <= 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setPage((current) => Math.min(data.totalPages, current + 1))
              }
              disabled={data.page >= data.totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <OrderDetailSheet
        market={market}
        orderId={selectedId}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </section>
  );
}

function OrdersTableShimmer() {
  return (
    <ShimmerTable
      className=""
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Balance</TableHead>
            <TableHead>Placed</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-24" />
            <Shimmer className="mt-1 h-3 w-32" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-28" />
            <Shimmer className="mt-1 h-3 w-24" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-20 rounded-full" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-16" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-3 w-28" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Placed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-24" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-28" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-20 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-16" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-3 w-28" />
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
