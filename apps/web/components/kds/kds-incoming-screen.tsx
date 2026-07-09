"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import type { KdsOrderCardDto } from "@repo/shared";

import { KdsOrderItemsList } from "@/components/kds/kds-order-items-list";

import { ChannelPill, TimingPill } from "@/components/kds/kds-tags";
import { KdsOrderCardsSkeleton, KDS_INCOMING_CARDS_GRID } from "@/components/kds/kds-order-cards-skeleton";
import { KdsOrderDetailSheet } from "@/components/kds/kds-order-detail-sheet";

import { useKdsList } from "@/hooks/kds/use-kds-list";
import {
  useAcceptKdsOrder,
  useCancelKdsOrder,
} from "@/hooks/kds/use-kds-order-actions";

const KDS_CANT_FULFIL_REASONS = [
  "Out of stock",
  "Ingredient unavailable",
  "Kitchen capacity",
  "Technical issue",
] as const;
const PREP_ETA_OPTIONS = [10, 15, 20, 30, 45, 60] as const;

type CantFulfilReason = (typeof KDS_CANT_FULFIL_REASONS)[number];

type TimingFilter = "instant" | "pre-order";
type FulfillmentFilter = "delivery" | "pickup";

const TIMING_OPTIONS: TimingFilter[] = ["instant", "pre-order"];
const FULFILLMENT_OPTIONS: FulfillmentFilter[] = ["delivery", "pickup"];

function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

function minutesSince(iso: string) {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) {
    return 0;
  }
  return Math.max(0, Math.round((Date.now() - ts) / 60_000));
}

export function KdsIncomingScreen() {
  const [timingFilters, setTimingFilters] = useState<Set<TimingFilter>>(
    () => new Set(TIMING_OPTIONS),
  );
  const [fulfillmentFilters, setFulfillmentFilters] = useState<
    Set<FulfillmentFilter>
  >(() => new Set(FULFILLMENT_OPTIONS));

  const timingParam = useMemo(
    () =>
      timingFilters.size === TIMING_OPTIONS.length
        ? undefined
        : Array.from(timingFilters),
    [timingFilters],
  );

  const fulfillmentParam = useMemo(
    () =>
      fulfillmentFilters.size === FULFILLMENT_OPTIONS.length
        ? undefined
        : Array.from(fulfillmentFilters),
    [fulfillmentFilters],
  );

  const query = useKdsList({
    station: "kitchen",
    view: "incoming",
    timing: timingParam,
    fulfillmentType: fulfillmentParam,
  });

  const accept = useAcceptKdsOrder();
  const cancel = useCancelKdsOrder();

  const [rejectTarget, setRejectTarget] = useState<KdsOrderCardDto | null>(
    null,
  );
  const [acceptTarget, setAcceptTarget] = useState<KdsOrderCardDto | null>(
    null,
  );
  const [prepEtaMinutes, setPrepEtaMinutes] = useState<number>(20);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<CantFulfilReason | "">("");
  const [rejectNotes, setRejectNotes] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);

  function toggleTiming(value: TimingFilter) {
    setTimingFilters((prev) => {
      const next = new Set(prev);
      if (next.has(value)) {
        next.delete(value);
      } else {
        next.add(value);
      }
      if (next.size === 0) {
        return new Set(TIMING_OPTIONS);
      }
      return next;
    });
  }

  function toggleFulfillment(value: FulfillmentFilter) {
    setFulfillmentFilters((prev) => {
      const next = new Set(prev);
      if (next.has(value)) {
        next.delete(value);
      } else {
        next.add(value);
      }
      if (next.size === 0) {
        return new Set(FULFILLMENT_OPTIONS);
      }
      return next;
    });
  }

  function submitCantFulfil() {
    if (!rejectTarget || !rejectReason) {
      return;
    }
    setRejectError(null);
    const reason = rejectNotes.trim()
      ? `${rejectReason} — ${rejectNotes.trim()}`
      : rejectReason;
    cancel.mutate(
      { orderId: rejectTarget.id, body: { reason, station: "kitchen" } },
      {
        onSuccess: () => {
          setRejectTarget(null);
          setRejectReason("");
          setRejectNotes("");
        },
        onError: (err) => {
          setRejectError(
            err instanceof Error ? err.message : "Failed to cancel order.",
          );
        },
      },
    );
  }

  function submitAccept() {
    if (!acceptTarget) {
      return;
    }
    setAcceptError(null);
    accept.mutate(
      {
        orderId: acceptTarget.id,
        body: { station: "kitchen", prepEtaMinutes },
      },
      {
        onSuccess: () => {
          setAcceptTarget(null);
          setPrepEtaMinutes(20);
        },
        onError: (err) => {
          setAcceptError(
            err instanceof Error ? err.message : "Failed to accept order.",
          );
        },
      },
    );
  }

  const orders = query.data?.orders ?? [];

  return (
    <>
      <div className="flex flex-wrap gap-2 border-b border-[#EDE4D8] bg-white/80 px-4 py-3 md:px-8">
        {FULFILLMENT_OPTIONS.map((channel) => (
          <button
            key={channel}
            type="button"
            onClick={() => toggleFulfillment(channel)}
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
        {TIMING_OPTIONS.map((timing) => (
          <button
            key={timing}
            type="button"
            onClick={() => toggleTiming(timing)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold capitalize",
              timingFilters.has(timing)
                ? timing === "instant"
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/30"
                  : "bg-teal-50 text-teal-800 ring-1 ring-teal-600/30"
                : "text-muted-foreground line-through opacity-50",
            )}
          >
            {timing === "instant" ? "Instant" : "Pre-Order"}
          </button>
        ))}
      </div>

      <div className="px-4 py-6 md:px-8 md:py-8">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-sky-800">
            <span className="inline-block size-2 rounded-full bg-sky-500" />
            {query.isLoading
              ? "Loading incoming orders…"
              : `${orders.length} new orders waiting`}
          </p>
          {query.isFetching && !query.isLoading ? (
            <span className="text-xs text-muted-foreground">Refreshing…</span>
          ) : null}
        </div>

        {query.isError ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <span>
              {query.error instanceof Error
                ? query.error.message
                : "Could not load incoming orders."}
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

        <div className={cn("mt-4", KDS_INCOMING_CARDS_GRID)}>
          {query.isLoading ? (
            <KdsOrderCardsSkeleton count={3} layout="grid" />
          ) : null}

          {!query.isLoading
            ? orders.map((order) => (
                <IncomingCard
                  key={order.id}
                  order={order}
                  isAccepting={
                    accept.isPending && accept.variables?.orderId === order.id
                  }
                  onOpenDetail={() => setDetailOrderId(order.id)}
                  onAccept={() => {
                    setAcceptError(null);
                    setAcceptTarget(order);
                    setPrepEtaMinutes(order.prepEtaMinutes ?? 20);
                  }}
                  onCantFulfil={() => {
                    setRejectError(null);
                    setRejectTarget(order);
                    setRejectReason("");
                    setRejectNotes("");
                  }}
                />
              ))
            : null}

          {!query.isLoading && !query.isError && orders.length === 0 ? (
            <p className="col-span-full text-sm text-muted-foreground">
              No incoming orders right now.
            </p>
          ) : null}
        </div>

        <section className="mt-10 rounded-xl border border-dashed border-[#CCC2B4] bg-white/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE4D8] pb-3">
            <p className="text-sm font-bold">Today&apos;s Pre-Orders</p>
            <p className="text-xs font-medium text-muted-foreground">
              0 booked today
            </p>
          </div>
          <div className="mt-8 flex min-h-[120px] items-center justify-center text-center text-sm text-muted-foreground">
            No pre-orders confirmed for today · Check the Pre-Orders tab for
            upcoming bookings.
          </div>
          <Button asChild className="mt-4 rounded-full" variant="outline">
            <Link href="/kds/pre-orders">Open Pre-Orders</Link>
          </Button>
        </section>
      </div>

      <Dialog
        open={!!acceptTarget}
        onOpenChange={(open) => {
          if (!open) {
            setAcceptTarget(null);
            setAcceptError(null);
          }
        }}
      >
        <DialogContent className="max-w-lg border-none p-6 ring-2 ring-primary/20 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              Confirm Prep ETA
            </DialogTitle>
          </DialogHeader>
          {acceptTarget ? (
            <div className="grid gap-4">
              <div className="rounded-xl bg-[#F3EBDC] px-4 py-2 text-sm font-semibold">
                {formatOrderRef(acceptTarget.displayReference)} · {acceptTarget.customerName}
              </div>
              <div className="rounded-xl bg-[#F5EFE3] px-4 py-3">
                <KdsOrderItemsList items={acceptTarget.items} variant="compact" />
              </div>

              <div className="grid gap-3">
                <span className="text-sm font-bold">Kitchen prep ETA</span>
                <div className="grid grid-cols-3 gap-2">
                  {PREP_ETA_OPTIONS.map((minutes) => (
                    <button
                      key={minutes}
                      type="button"
                      onClick={() => setPrepEtaMinutes(minutes)}
                      className={cn(
                        "rounded-xl border px-3 py-3 text-sm font-bold transition",
                        prepEtaMinutes === minutes
                          ? "border-primary bg-primary text-primary-foreground ring-2 ring-primary/30"
                          : "border-[#DDD3C5] bg-[#FAF6EF] hover:border-primary/40",
                      )}
                    >
                      {minutes} min
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Customers will see this as Prep ETA, separate from delivery ETA.
                </p>
              </div>

              {acceptError ? (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                  {acceptError}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <Button
                  className="flex-1 rounded-xl bg-[#EDE4D6] px-4 py-6 text-foreground"
                  type="button"
                  variant="secondary"
                  onClick={() => setAcceptTarget(null)}
                  disabled={accept.isPending}
                >
                  Go Back
                </Button>
                <Button
                  className="flex-[2] rounded-xl px-4 py-6 text-base font-bold"
                  disabled={accept.isPending}
                  type="button"
                  onClick={submitAccept}
                >
                  {accept.isPending ? "Accepting…" : "Accept Order"}
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!rejectTarget}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null);
            setRejectError(null);
          }
        }}
      >
        <DialogContent className="max-w-lg border-none p-6 ring-2 ring-destructive/30 sm:max-w-lg">
          <div className="h-1 w-full rounded-t-lg bg-destructive" aria-hidden />
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              Can&apos;t Fulfil Order
            </DialogTitle>
          </DialogHeader>
          {rejectTarget ? (
            <div className="grid gap-4">
              <div className="rounded-xl bg-[#F3EBDC] px-4 py-2 text-sm font-semibold">
                {formatOrderRef(rejectTarget.displayReference)}
              </div>
              <div className="rounded-xl bg-[#F5EFE3] px-4 py-3">
                <KdsOrderItemsList items={rejectTarget.items} variant="compact" />
              </div>

              <div className="grid gap-3">
                <span className="text-sm font-bold">
                  Reason for not fulfilling
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {KDS_CANT_FULFIL_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setRejectReason(reason)}
                      className={`rounded-xl border px-3 py-3 text-left text-xs font-semibold transition ${
                        rejectReason === reason
                          ? "border-primary bg-primary/10 text-foreground ring-2 ring-primary/40"
                          : "border-[#DDD3C5] bg-[#FAF6EF] hover:border-primary/40"
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-bold" htmlFor="kds-notes">
                  Additional notes (optional)
                </label>
                <Textarea
                  id="kds-notes"
                  className="min-h-[100px] rounded-xl border-[#DDD3C5] bg-[#FAF6EF]"
                  placeholder="Describe the issue so the customer can be informed..."
                  value={rejectNotes}
                  onChange={(event) => setRejectNotes(event.target.value)}
                />
              </div>

              {rejectError ? (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">
                  {rejectError}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <Button
                  className="flex-1 rounded-xl bg-[#EDE4D6] px-4 py-6 text-foreground"
                  type="button"
                  variant="secondary"
                  onClick={() => setRejectTarget(null)}
                  disabled={cancel.isPending}
                >
                  Go Back
                </Button>
                <Button
                  className="flex-[2] rounded-xl bg-destructive px-4 py-6 text-base font-bold text-white hover:bg-destructive/90"
                  disabled={!rejectReason || cancel.isPending}
                  type="button"
                  onClick={submitCantFulfil}
                >
                  {cancel.isPending
                    ? "Submitting…"
                    : "Submit & Notify Customer"}
                </Button>
              </div>
              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <span aria-hidden className="text-base">
                  ⚠️
                </span>
                Customer will be notified automatically by SMS &amp; email.
              </p>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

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

const INCOMING_CARD_MAX_ITEMS = 3;

function IncomingCard({
  order,
  isAccepting,
  onOpenDetail,
  onAccept,
  onCantFulfil,
}: {
  order: KdsOrderCardDto;
  isAccepting: boolean;
  onOpenDetail: () => void;
  onAccept: () => void;
  onCantFulfil: () => void;
}) {
  const receivedMinutesAgo = minutesSince(order.placedAt);
  const [itemsOpen, setItemsOpen] = useState(false);
  const hasMoreItems = order.items.length > INCOMING_CARD_MAX_ITEMS;

  return (
    <>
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
        className="flex h-[292px] w-full cursor-pointer flex-col rounded-2xl border-2 border-sky-600/40 bg-white p-4 shadow-sm transition hover:border-sky-600/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <header className="shrink-0">
          <span className="text-base font-bold sm:text-lg">
            {formatOrderRef(order.displayReference)}
          </span>
        </header>
        <div className="mt-2 flex shrink-0 flex-wrap gap-2">
          <TimingPill timing={order.timing} />
          <ChannelPill channel={order.fulfillmentType} />
        </div>
        <div className="mt-3 h-[92px] shrink-0 overflow-hidden">
          <KdsOrderItemsList
            items={order.items}
            variant="compact"
            maxVisible={INCOMING_CARD_MAX_ITEMS}
            clampItemNames
            showOverflowHint={false}
          />
          {hasMoreItems ? (
            <button
              type="button"
              className="mt-1.5 text-xs font-semibold text-primary underline-offset-2 hover:underline"
              onClick={(e) => {
                e.stopPropagation();
                setItemsOpen(true);
              }}
            >
              View more
            </button>
          ) : null}
        </div>
        <div className="mt-auto shrink-0">
          <p className="truncate text-xs text-muted-foreground">
            Received {receivedMinutesAgo}m ago · {order.customerName}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button
              className="h-11 rounded-xl px-2 text-xs font-semibold sm:px-3 sm:text-sm"
              size="lg"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAccept();
              }}
              disabled={isAccepting}
            >
              {isAccepting ? "Accepting…" : "Accept"}
            </Button>
            <Button
              className="h-11 rounded-xl px-2 text-xs font-semibold sm:px-3 sm:text-sm"
              variant="outline"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCantFulfil();
              }}
            >
              Can&apos;t Fulfil
            </Button>
          </div>
        </div>
      </article>

      <Dialog open={itemsOpen} onOpenChange={setItemsOpen}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto border-none p-4 sm:max-w-md sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {formatOrderRef(order.displayReference)}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="flex flex-wrap gap-2">
              <TimingPill timing={order.timing} />
              <ChannelPill channel={order.fulfillmentType} />
            </div>
            <p className="text-sm text-muted-foreground">
              Received {receivedMinutesAgo}m ago · {order.customerName}
            </p>
            <div className="rounded-xl bg-[#F5EFE3] px-4 py-3">
              <KdsOrderItemsList items={order.items} variant="detailed" />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
