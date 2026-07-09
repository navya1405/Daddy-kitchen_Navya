"use client";

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { KdsOrderCardDto } from "@repo/shared";

import { ChannelPill, TimingPill } from "@/components/kds/kds-tags";
import { KdsOrderCardsSkeleton } from "@/components/kds/kds-order-cards-skeleton";
import { KdsOrderDetailSheet } from "@/components/kds/kds-order-detail-sheet";
import { formatDuration } from "@/components/kds/kds-live-clock";

import { useKdsList } from "@/hooks/kds/use-kds-list";
import { useUpdateKdsOrderStatus } from "@/hooks/kds/use-kds-order-actions";

type TimingFilter = "instant" | "pre-order";
type FulfillmentFilter = "delivery" | "pickup";

const TIMING_OPTIONS: TimingFilter[] = ["instant", "pre-order"];
const FULFILLMENT_OPTIONS: FulfillmentFilter[] = ["delivery", "pickup"];

function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

function waitingSecondsSince(iso: string | null) {
  if (!iso) return 0;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((Date.now() - ts) / 1000));
}

export function KdsQueueScreen() {
  const [timingFilters, setTimingFilters] = useState<Set<TimingFilter>>(
    () => new Set(TIMING_OPTIONS),
  );
  const [fulfillmentFilters, setFulfillmentFilters] = useState<
    Set<FulfillmentFilter>
  >(() => new Set(FULFILLMENT_OPTIONS));

  const timing = useMemo(
    () =>
      timingFilters.size === TIMING_OPTIONS.length
        ? undefined
        : Array.from(timingFilters),
    [timingFilters],
  );
  const fulfillmentType = useMemo(
    () =>
      fulfillmentFilters.size === FULFILLMENT_OPTIONS.length
        ? undefined
        : Array.from(fulfillmentFilters),
    [fulfillmentFilters],
  );

  const query = useKdsList({
    station: "kitchen",
    view: "queue",
    timing,
    fulfillmentType,
  });
  const startPrep = useUpdateKdsOrderStatus();
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);

  function toggle<T>(
    setter: (fn: (prev: Set<T>) => Set<T>) => void,
    options: T[],
    value: T,
  ) {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      if (next.size === 0) return new Set(options);
      return next;
    });
  }

  const orders = query.data?.orders ?? [];

  function startNext() {
    const next = orders[0];
    if (!next) return;
    startPrep.mutate({
      orderId: next.id,
      body: { status: "preparing", station: "kitchen" },
    });
  }

  function startOrder(order: KdsOrderCardDto) {
    startPrep.mutate({
      orderId: order.id,
      body: { status: "preparing", station: "kitchen" },
    });
  }

  return (
    <>
      <div className="flex flex-wrap gap-2 border-b border-[#EDE4D8] bg-white/80 px-4 py-3 md:px-8">
        {FULFILLMENT_OPTIONS.map((channel) => (
          <button
            key={channel}
            type="button"
            onClick={() =>
              toggle(setFulfillmentFilters, FULFILLMENT_OPTIONS, channel)
            }
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold capitalize",
              fulfillmentFilters.has(channel)
                ? channel === "delivery"
                  ? "bg-teal-50 text-teal-700 ring-1 ring-teal-600/30"
                  : "bg-sky-50 text-sky-700 ring-1 ring-sky-600/30"
                : "text-muted-foreground line-through opacity-50",
            )}
          >
            {channel === "delivery" ? "Delivery" : "Pickup"}
          </button>
        ))}
        <span className="h-6 w-px self-center bg-border" aria-hidden />
        {TIMING_OPTIONS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => toggle(setTimingFilters, TIMING_OPTIONS, value)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold capitalize",
              timingFilters.has(value)
                ? value === "instant"
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/30"
                  : "bg-teal-50 text-teal-800 ring-1 ring-teal-600/30"
                : "text-muted-foreground line-through opacity-50",
            )}
          >
            {value === "instant" ? "Instant" : "Pre-Order"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE4D8] bg-white/60 px-4 py-3 md:px-8">
        <p className="text-sm font-semibold text-muted-foreground">
          {query.isLoading
            ? "Loading queue…"
            : `${orders.length} orders waiting in queue`}
          {query.isFetching && !query.isLoading ? " · refreshing" : ""}
        </p>
        <Button
          className="rounded-full px-6 font-bold"
          type="button"
          onClick={startNext}
          disabled={orders.length === 0 || startPrep.isPending}
        >
          {startPrep.isPending ? "Starting…" : "Pull Next →"}
        </Button>
      </div>

      {query.isError ? (
        <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive md:mx-8">
          <span>
            {query.error instanceof Error
              ? query.error.message
              : "Could not load queue."}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => query.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : null}

      <div className="px-4 py-6 md:px-8 md:py-8">
        <div className="flex gap-4 overflow-x-auto pb-4">
          {query.isLoading ? (
            <KdsOrderCardsSkeleton count={3} variant="active" />
          ) : (
            orders.map((order, idx) => {
            const waitSeconds = waitingSecondsSince(
              order.confirmedAt ?? order.placedAt,
            );
            return (
              <article
                key={order.id}
                role="button"
                tabIndex={0}
                onClick={() => setDetailOrderId(order.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setDetailOrderId(order.id);
                  }
                }}
                className="min-w-[240px] max-w-[280px] flex-1 cursor-pointer rounded-2xl border border-[#E0D5C5] bg-white p-4 shadow-sm transition hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
                    {idx + 1}
                  </span>
                  <div className="text-right">
                    <p className="text-lg font-bold">
                      {formatOrderRef(order.displayReference)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Wait: {formatDuration(waitSeconds)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <TimingPill timing={order.timing} />
                  <ChannelPill channel={order.fulfillmentType} />
                </div>
                <div className="my-3 border-t border-dashed border-border" />
                <ul className="space-y-1 text-sm">
                  {order.items.map((line) => (
                    <li key={line.id}>
                      <span className="font-semibold">{line.quantity}×</span>{" "}
                      {line.name}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-5 w-full rounded-xl border-primary py-6 text-base font-bold text-primary hover:bg-primary/10"
                  type="button"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    startOrder(order);
                  }}
                  disabled={
                    startPrep.isPending &&
                    startPrep.variables?.orderId === order.id
                  }
                >
                  {startPrep.isPending &&
                  startPrep.variables?.orderId === order.id
                    ? "Starting…"
                    : "Pull into Active"}
                </Button>
              </article>
            );
          })
          )}
          {!query.isLoading && orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No orders waiting in queue.
            </p>
          ) : null}
        </div>
      </div>

      <KdsOrderDetailSheet
        orderId={detailOrderId}
        open={!!detailOrderId}
        onOpenChange={(open) => {
          if (!open) setDetailOrderId(null);
        }}
      />
    </>
  );
}
