"use client";

import { CheckIcon, PlayIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { KdsOrderCardDto, KdsOrderItemDto } from "@repo/shared";

import { ChannelPill, TimingPill } from "@/components/kds/kds-tags";
import { KdsOrderCardsSkeleton } from "@/components/kds/kds-order-cards-skeleton";
import { KdsOrderDetailSheet } from "@/components/kds/kds-order-detail-sheet";
import {
  formatDuration,
  useLiveSeconds,
} from "@/components/kds/kds-live-clock";

import { useKdsList } from "@/hooks/kds/use-kds-list";
import {
  useUpdateKdsOrderItemStatus,
  useUpdateKdsOrderStatus,
} from "@/hooks/kds/use-kds-order-actions";
import { updateKdsOrderItemStatus as updateKdsOrderItemStatusRequest } from "@/services/kds/kds.service";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";
import { useQueryClient } from "@tanstack/react-query";
import { kdsKeys } from "@/lib/kds/kds-query-keys";

type TimingFilter = "instant" | "pre-order";
type FulfillmentFilter = "delivery" | "pickup";

const TIMING_OPTIONS: TimingFilter[] = ["instant", "pre-order"];
const FULFILLMENT_OPTIONS: FulfillmentFilter[] = ["delivery", "pickup"];

function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

function elapsedSeconds(order: KdsOrderCardDto): number {
  const startIso = order.confirmedAt ?? order.placedAt;
  const ts = new Date(startIso).getTime();
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((Date.now() - ts) / 1000));
}

function urgencyTone(seconds: number) {
  if (seconds < 8 * 60) return "border-emerald-500 text-emerald-600";
  if (seconds < 15 * 60) return "border-orange-500 text-orange-600";
  return "border-red-500 text-red-600";
}

function allItemsReady(items: KdsOrderItemDto[]): boolean {
  if (items.length === 0) return false;
  return items.every((line) => line.status === "ready");
}

export function KdsActiveScreen() {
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
    view: "active",
    timing,
    fulfillmentType,
  });

  const itemStatus = useUpdateKdsOrderItemStatus();
  const orderStatus = useUpdateKdsOrderStatus();
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();

  const [itemError, setItemError] = useState<string | null>(null);
  const [bulkPendingId, setBulkPendingId] = useState<string | null>(null);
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

  function markReady(order: KdsOrderCardDto) {
    orderStatus.mutate({
      orderId: order.id,
      body: { status: "ready", station: "kitchen" },
    });
  }

  function advanceItem(order: KdsOrderCardDto, item: KdsOrderItemDto) {
    setItemError(null);
    if (item.status === "pending") {
      itemStatus.mutate(
        { orderId: order.id, itemId: item.id, body: { status: "preparing" } },
        {
          onError: (err) =>
            setItemError(err instanceof Error ? err.message : "Update failed."),
        },
      );
    } else if (item.status === "preparing") {
      itemStatus.mutate(
        { orderId: order.id, itemId: item.id, body: { status: "ready" } },
        {
          onError: (err) =>
            setItemError(err instanceof Error ? err.message : "Update failed."),
        },
      );
    }
  }

  async function markAllReady(order: KdsOrderCardDto) {
    setItemError(null);
    setBulkPendingId(order.id);
    try {
      for (const item of order.items) {
        if (item.status === "ready" || item.status === "cancelled") continue;
        if (item.status === "pending") {
          await updateKdsOrderItemStatusRequest(outletCode, order.id, item.id, {
            status: "preparing",
          });
        }
        await updateKdsOrderItemStatusRequest(outletCode, order.id, item.id, {
          status: "ready",
        });
      }
      qc.invalidateQueries({ queryKey: kdsKeys.lists(outletCode) });
      qc.invalidateQueries({ queryKey: kdsKeys.orders(outletCode) });
    } catch (err) {
      setItemError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBulkPendingId(null);
    }
  }

  const orders = query.data?.orders ?? [];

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

      <div className="border-b border-[#EDE4D8] bg-white/50 px-4 py-2 md:px-8">
        <p className="text-sm text-muted-foreground">
          {query.isLoading
            ? "Loading active orders…"
            : `${orders.length} orders in preparation`}
          {query.isFetching && !query.isLoading ? " · refreshing" : ""}
        </p>
      </div>

      {query.isError ? (
        <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive md:mx-8">
          <span>
            {query.error instanceof Error
              ? query.error.message
              : "Could not load."}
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
          {itemError ? (
            <p className="w-full rounded-md bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
              {itemError}
            </p>
          ) : null}
          {query.isLoading ? (
            <KdsOrderCardsSkeleton count={3} variant="active" />
          ) : (
            orders.map((order) => (
              <ActiveOrderCard
                key={order.id}
                order={order}
                busy={
                  orderStatus.isPending &&
                  orderStatus.variables?.orderId === order.id
                }
                bulkBusy={bulkPendingId === order.id}
                onAdvanceItem={(item) => advanceItem(order, item)}
                onAllReady={() => markAllReady(order)}
                onMarkReady={() => markReady(order)}
                onOpenDetail={() => setDetailOrderId(order.id)}
              />
            ))
          )}
          {!query.isLoading && orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing in active preparation.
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

function ActiveOrderCard({
  order,
  busy,
  bulkBusy,
  onAdvanceItem,
  onAllReady,
  onMarkReady,
  onOpenDetail,
}: {
  order: KdsOrderCardDto;
  busy: boolean;
  bulkBusy: boolean;
  onAdvanceItem: (item: KdsOrderItemDto) => void;
  onAllReady: () => void;
  onMarkReady: () => void;
  onOpenDetail: () => void;
}) {
  const initialElapsed = elapsedSeconds(order);
  const live = useLiveSeconds(initialElapsed);
  const tone = urgencyTone(live);
  const ready = allItemsReady(order.items);

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onOpenDetail}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpenDetail();
        }
      }}
      className={cn(
        "flex min-w-[260px] max-w-[310px] flex-1 cursor-pointer flex-col rounded-2xl border-2 bg-white p-4 shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        tone.split(" ")[0],
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="text-lg font-bold">
          {formatOrderRef(order.displayReference)}
        </span>
        <div className="text-right">
          <p
            className={cn(
              "text-2xl font-bold tabular-nums",
              tone.split(" ")[1],
            )}
          >
            {formatDuration(live)}
          </p>
          <p className="text-[0.6875rem] font-medium uppercase tracking-wide text-muted-foreground">
            elapsed
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <TimingPill timing={order.timing} />
        <ChannelPill channel={order.fulfillmentType} />
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {order.items.map((line) => (
          <li key={line.id} className="flex items-center gap-2">
            <span className="font-semibold">{line.quantity}×</span>
            <span className="flex-1">{line.name}</span>
            <button
              type="button"
              disabled={
                line.status === "ready" ||
                line.status === "cancelled" ||
                bulkBusy
              }
              className={cn(
                "inline-flex min-h-11 min-w-24 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold uppercase tracking-wide transition-colors",
                line.status === "ready"
                  ? "bg-emerald-100 text-emerald-800"
                  : line.status === "preparing"
                    ? "bg-amber-100 text-amber-800 hover:bg-amber-200 active:bg-amber-300"
                    : "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80",
              )}
              onClick={(e) => {
                e.stopPropagation();
                onAdvanceItem(line);
              }}
            >
              {line.status === "pending" ? (
                <>
                  <PlayIcon className="size-4 shrink-0 fill-current" aria-hidden />
                  Start
                </>
              ) : (
                <>
                  <CheckIcon className="size-4 shrink-0" aria-hidden />
                  Ready
                </>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-4 grid gap-2">
        {!ready ? (
          <Button
            type="button"
            variant="outline"
            className="w-full rounded-xl py-5 text-base font-semibold"
            disabled={bulkBusy}
            onClick={(e) => {
              e.stopPropagation();
              onAllReady();
            }}
          >
            <CheckIcon className="size-5 shrink-0" aria-hidden />
            {bulkBusy ? "Marking all…" : "All ready"}
          </Button>
        ) : null}
        <Button
          type="button"
          className="w-full rounded-xl py-6 text-base font-bold"
          disabled={busy || !ready}
          onClick={(e) => {
            e.stopPropagation();
            onMarkReady();
          }}
        >
          {ready ? <CheckIcon className="size-5 shrink-0" aria-hidden /> : null}
          {busy ? "Updating…" : ready ? "Mark Ready" : "Awaiting items"}
        </Button>
      </div>
    </article>
  );
}
