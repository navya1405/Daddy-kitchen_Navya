"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";
import { useDeliveryHistory } from "@/hooks/delivery/use-delivery-history";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";

import { DeliveryOrderCard } from "./delivery-order-card";

const PAGE_SIZE = 8;
const HISTORY_LIMIT = 100;

function toIsoStart(date: string): string {
  return new Date(`${date}T00:00:00.000Z`).toISOString();
}

function toIsoEnd(date: string): string {
  return new Date(`${date}T23:59:59.999Z`).toISOString();
}

export function DeliveryHistoryScreen() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const outletCode = useCurrentOutletCode();

  const hasFilter = from !== "" || to !== "";

  const query = useDeliveryHistory({
    from: from ? toIsoStart(from) : undefined,
    to: to ? toIsoEnd(to) : undefined,
    outletCode,
    limit: HISTORY_LIMIT,
  });

  const orders = useMemo(() => query.data ?? [], [query.data]);
  const pageCount = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));

  // Keep the current page in range as filters change the result size.
  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  const pageOrders = orders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function clearFilter() {
    setFrom("");
    setTo("");
    setPage(1);
  }

  return (
    <section className="space-y-4 px-4 py-5">
      <header className="space-y-0.5">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          History
        </h1>
        <p className="text-sm text-muted-foreground">
          {hasFilter ? "Filtered deliveries" : "All your past deliveries"}
        </p>
      </header>

      <Card className="border-border">
        <CardContent className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="delivery-history-from">From</Label>
              <Input
                id="delivery-history-from"
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="delivery-history-to">To</Label>
              <Input
                id="delivery-history-to"
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => {
                  setTo(event.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
          <Button
            variant="outline"
            className="h-10 w-full"
            onClick={clearFilter}
            disabled={!hasFilter}
          >
            Clear filter
          </Button>
        </CardContent>
      </Card>

      {query.isLoading ? (
        <CardListSkeleton count={3} height="h-40" />
      ) : query.isError ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm font-medium text-destructive">
          Couldn&apos;t load history.
        </p>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Inbox className="size-6" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            {hasFilter ? "No deliveries in this range" : "No deliveries yet"}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {pageOrders.map((order) => (
              <DeliveryOrderCard key={order.id} order={order} />
            ))}
          </div>

          {pageCount > 1 ? (
            <div className="flex items-center justify-between gap-3 pt-1">
              <Button
                variant="outline"
                size="sm"
                className="h-10"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="size-4" />
                Prev
              </Button>
              <span className="text-sm font-medium text-muted-foreground">
                Page {page} of {pageCount}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-10"
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                disabled={page >= pageCount}
              >
                Next
                <ChevronRight className="size-4" />
              </Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
