"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";

import type {
  AdminRefundListQuery,
  AdminRefundStatusFilter,
  Market,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { RefundDetailSheet } from "@/components/admin/refunds/refund-detail-sheet";
import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminRefunds } from "@/hooks/admin/refunds/use-refunds";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type RefundsManagerProps = {
  market: Market;
};

const STATUS_TABS: Array<{ label: string; value: AdminRefundStatusFilter }> = [
  { label: "Pending", value: "pending" },
  { label: "Initiated", value: "initiated" },
  { label: "Completed", value: "completed" },
  { label: "Failed", value: "failed" },
  { label: "All", value: "all" },
];

const PAGE_SIZE = 20;

export function RefundsManager({ market }: RefundsManagerProps) {
  const locale = marketDefaults[market].locale;
  const [status, setStatus] = useState<AdminRefundStatusFilter>("pending");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query: AdminRefundListQuery = useMemo(
    () => ({
      status,
      page,
      pageSize: PAGE_SIZE,
      ...(search ? { search } : {}),
      ...(fromDate ? { from: new Date(`${fromDate}T00:00:00.000Z`).toISOString() } : {}),
      ...(toDate ? { to: new Date(`${toDate}T23:59:59.999Z`).toISOString() } : {}),
    }),
    [fromDate, page, search, status, toDate],
  );

  const refundsQuery = useAdminRefunds(market, query);
  const data = refundsQuery.data;

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">Refunds</h1>
          <p className="text-sm text-muted-foreground">
            Track queued, initiated, completed, and failed refunds for your outlet.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => void refundsQuery.refetch()}
          disabled={refundsQuery.isFetching}
        >
          <RefreshCw className={cn("size-3.5", refundsQuery.isFetching && "animate-spin")} />
          Refresh
        </Button>
      </header>

      <Tabs
        value={status}
        onValueChange={(value) => {
          setStatus(value as AdminRefundStatusFilter);
          setPage(1);
        }}
      >
        <TabsList className="flex h-auto flex-wrap justify-start">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search order, customer, email, or gateway reference"
            className="pl-9"
          />
        </div>
        <Input
          type="date"
          value={fromDate}
          onChange={(event) => {
            setFromDate(event.target.value);
            setPage(1);
          }}
          aria-label="From date"
        />
        <Input
          type="date"
          value={toDate}
          onChange={(event) => {
            setToDate(event.target.value);
            setPage(1);
          }}
          aria-label="To date"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {refundsQuery.isPending ? (
            <RefundsTableShimmer />
          ) : refundsQuery.isError ? (
            <div className="p-6 text-sm text-destructive">
              Couldn&apos;t load refunds. Please try again.
            </div>
          ) : !data || data.refunds.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No refunds match this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Processed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.refunds.map((refund) => (
                    <TableRow
                      key={refund.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedId(refund.id)}
                    >
                      <TableCell>
                        <span className="font-medium text-foreground">
                          {refund.orderDisplayReference}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {refund.orderPublicId}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span>{refund.customerName}</span>
                        {refund.customerEmail ? (
                          <span className="block text-xs text-muted-foreground">
                            {refund.customerEmail}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="capitalize">
                        {refund.method.replace("_", " ")}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={refund.status} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatMoney(refund.amountMinor, refund.currencyCode, locale)}
                      </TableCell>
                      <TableCell className="max-w-[220px] truncate text-muted-foreground">
                        {refund.reason ?? "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(refund.createdAt).toLocaleString(locale)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {refund.processedAt
                          ? new Date(refund.processedAt).toLocaleString(locale)
                          : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {data && data.totalPages > 1 ? (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Page {data.page} of {data.totalPages} · {data.total} refund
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
              onClick={() => setPage((current) => Math.min(data.totalPages, current + 1))}
              disabled={data.page >= data.totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <RefundDetailSheet
        market={market}
        refundId={selectedId}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </section>
  );
}

function RefundsTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-x-auto"
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Method</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead>Reason</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Processed</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-24" />
            <Shimmer className="mt-1 h-3 w-28" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-28" />
            <Shimmer className="mt-1 h-3 w-36" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-20 rounded-full" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-32" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-3 w-28" />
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
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Processed</TableHead>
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
                    <Shimmer className="h-4 w-20" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-20 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-32" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-3 w-28" />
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

function StatusBadge({ status }: { status: string }) {
  const variant = status === "failed" ? "destructive" : status === "completed" ? "secondary" : "default";
  return <Badge variant={variant}>{status}</Badge>;
}
