"use client";

import { useMemo, useState } from "react";
import { Inbox } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeliveryHistory } from "@/hooks/delivery/use-delivery-history";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";

import { DeliveryOrderCard } from "./delivery-order-card";

function defaultRange(): { from: string; to: string } {
  const now = new Date();
  const to = new Date(now);
  const from = new Date(now);
  from.setDate(from.getDate() - 7);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function toIsoStart(date: string): string {
  return new Date(`${date}T00:00:00.000Z`).toISOString();
}

function toIsoEnd(date: string): string {
  return new Date(`${date}T23:59:59.999Z`).toISOString();
}

export function DeliveryHistoryScreen() {
  const initial = useMemo(defaultRange, []);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const outletCode = useCurrentOutletCode();

  const query = useDeliveryHistory({
    from: from ? toIsoStart(from) : undefined,
    to: to ? toIsoEnd(to) : undefined,
    outletCode,
  });

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          History
        </h1>
        <p className="text-sm text-muted-foreground">
          Past deliveries by date range
        </p>
      </header>

      <Card className="border-border">
        <CardContent className="grid grid-cols-2 gap-3 p-4">
          <div className="space-y-1">
            <Label htmlFor="delivery-history-from">From</Label>
            <Input
              id="delivery-history-from"
              type="date"
              value={from}
              max={to}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="delivery-history-to">To</Label>
            <Input
              id="delivery-history-to"
              type="date"
              value={to}
              min={from}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {query.isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
      ) : query.isError ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm font-medium text-destructive">
          Couldn&apos;t load history.
        </p>
      ) : (query.data ?? []).length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Inbox className="size-6" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            No deliveries in this range
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {(query.data ?? []).map((order) => (
            <DeliveryOrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </section>
  );
}
