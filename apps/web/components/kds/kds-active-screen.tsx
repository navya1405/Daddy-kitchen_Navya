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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import type { KdsActiveOrder } from "@/components/kds/kds-mock-data";
import {
  MOCK_DELIVERY_PARTNERS,
  formatOrderRef,
  itemLineSummary,
  slugFromDisplayRef,
} from "@/components/kds/kds-mock-data";
import { KDS_BASE_PATH } from "@/components/kds/kds-routes";

import { KdsFilterToolbar, useKdsOrderFilters } from "@/components/kds/kds-filters";

import { formatDuration, useLiveSeconds } from "@/components/kds/kds-live-clock";

import { ChannelPill, TimingPill } from "@/components/kds/kds-tags";

import { useKdsWorkspace } from "@/components/kds/kds-workspace-context";

function borderForUrgency(u: KdsActiveOrder["urgency"]) {
  if (u === "green") {
    return "border-emerald-500";
  }
  if (u === "orange") {
    return "border-orange-500";
  }
  return "border-red-500";
}

function textForUrgency(u: KdsActiveOrder["urgency"]) {
  if (u === "green") {
    return "text-emerald-600";
  }
  if (u === "orange") {
    return "text-orange-600";
  }
  return "text-red-600";
}

function orderSlug(displayRef: string) {
  return slugFromDisplayRef(displayRef);
}

function ActiveOrderCard({
  order,
  onMarkReady,
}: {
  order: KdsActiveOrder;
  onMarkReady: (order: KdsActiveOrder) => void;
}) {
  const liveElapsed = useLiveSeconds(order.elapsedPrepSeconds);

  return (
    <article
      className={cn(
        "flex min-w-[260px] max-w-[310px] flex-1 flex-col rounded-2xl border-2 bg-white p-4 shadow-sm",
        borderForUrgency(order.urgency),
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Link
            className="text-lg font-bold hover:underline"
            href={`${KDS_BASE_PATH}/order/${orderSlug(order.displayRef)}`}
          >
            {formatOrderRef(order.displayRef)}
          </Link>
        </div>
        <div className="text-right">
          <p
            className={cn(
              "text-2xl font-bold tabular-nums",
              textForUrgency(order.urgency),
            )}
          >
            {formatDuration(liveElapsed)}
          </p>
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            elapsed
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <TimingPill timing={order.timing} />
        <ChannelPill channel={order.channel} />
        {order.amendedBadge ? (
          <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-semibold text-white">
            AMENDED
          </span>
        ) : null}
      </div>
      <ul className="mt-4 list-disc space-y-1 pl-4 text-sm">
        {order.items.map((line) => (
          <li key={`${order.id}-${line.name}`}>
            <span className="font-semibold">{line.qty}×</span> {line.name}
          </li>
        ))}
      </ul>
      <Button
        className="mt-auto w-full rounded-xl py-6 text-base font-bold"
        type="button"
        onClick={() => onMarkReady(order)}
      >
        Mark Ready ✓
      </Button>
    </article>
  );
}

type ReadyFlow =
  | { kind: "counter"; order: KdsActiveOrder }
  | { kind: "waiter"; order: KdsActiveOrder; digits: string }
  | {
      kind: "delivery";
      order: KdsActiveOrder;
      partnerId: string;
    };

export function KdsActiveScreen() {
  const { active, completeActive } = useKdsWorkspace();
  const filters = useKdsOrderFilters();
  const [flow, setFlow] = useState<ReadyFlow | null>(null);

  const visible = useMemo(
    () => active.filter(filters.matchesFilters),
    [active, filters.matchesFilters],
  );

  function openReady(order: KdsActiveOrder) {
    if (order.channel === "pickup") {
      setFlow({ kind: "counter", order });
      return;
    }
    if (order.channel === "walk-in") {
      setFlow({ kind: "waiter", order, digits: "" });
      return;
    }
    setFlow({
      kind: "delivery",
      order,
      partnerId: MOCK_DELIVERY_PARTNERS[0]?.id ?? "",
    });
  }

  function closeFlow() {
    setFlow(null);
  }

  const counterOrder = flow?.kind === "counter" ? flow.order : null;
  const waiterFlow = flow?.kind === "waiter" ? flow : null;
  const deliveryFlow = flow?.kind === "delivery" ? flow : null;

  function finishHandoff(order: KdsActiveOrder, label: string) {
    completeActive({ order, fulfilmentSummary: label });
    closeFlow();
  }

  return (
    <>
      <KdsFilterToolbar
        category={filters.category}
        onCategory={filters.onCategory}
        channelFilters={filters.channelFilters}
        toggleChannel={filters.toggleChannel}
        timingFilters={filters.timingFilters}
        toggleTiming={filters.toggleTiming}
      />

      <div className="border-b border-[#EDE4D8] bg-white/50 px-4 py-2 md:px-8">
        <p className="text-sm text-muted-foreground">
          {active.length} orders in preparation · sorted by elapsed time
        </p>
      </div>

      <div className="px-4 py-6 md:px-8 md:py-8">
        <div className="flex gap-4 overflow-x-auto pb-4">
          {visible.map((order) => (
            <ActiveOrderCard
              key={order.id}
              order={order}
              onMarkReady={openReady}
            />
          ))}
          {visible.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing in active preparation.
            </p>
          ) : null}
        </div>
      </div>

      <Dialog
        open={!!counterOrder}
        onOpenChange={(open) => {
          if (!open) {
            closeFlow();
          }
        }}
      >
        <DialogContent
          showCloseButton
          className="max-w-md border border-sky-500/40 bg-popover shadow-xl sm:max-w-md"
        >
          {counterOrder ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="text-xl font-bold">
                    {formatOrderRef(counterOrder.displayRef)}
                  </DialogTitle>
                  <span className="rounded-full bg-sky-600 px-3 py-0.5 text-xs font-bold text-white">
                    Pickup
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-center gap-3 py-2 text-center">
                <span className="flex size-16 items-center justify-center rounded-xl bg-primary text-lg">
                  📦
                </span>
                <p className="text-xl font-bold">Ready for Counter Collection</p>
                <p className="text-sm text-muted-foreground">
                  Order is packed. Notify counter to call customer.
                </p>
                <p className="text-xs text-muted-foreground">
                  {itemLineSummary(counterOrder.items)}
                </p>
              </div>
              <Button
                className="w-full rounded-xl py-6 text-base font-bold"
                type="button"
                onClick={() =>
                  finishHandoff(counterOrder, "Counter notification sent")
                }
              >
                Send to Counter
              </Button>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!waiterFlow}
        onOpenChange={(open) => {
          if (!open) {
            closeFlow();
          }
        }}
      >
        <DialogContent className="max-w-lg border-2 border-primary sm:max-w-lg">
          {waiterFlow ? (
            <>
              <DialogHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="text-xl font-bold">
                    {formatOrderRef(waiterFlow.order.displayRef)}
                  </DialogTitle>
                  <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                    Walk-in
                  </span>
                </div>
              </DialogHeader>
              <div className="space-y-2 text-center">
                <p className="text-2xl font-bold">Assign to Waiter</p>
                <p className="text-sm text-muted-foreground">
                  Enter waiter number to confirm handoff.
                </p>
              </div>
              <div className="rounded-xl border border-primary bg-[#FFF6EA] px-4 py-6 text-center font-mono text-4xl font-bold tracking-widest text-primary">
                Waiter #{waiterFlow.digits || "—"}
              </div>
              <p className="text-center text-xs text-muted-foreground">
                Use the tablet numpad — or tap the digits below
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                  <button
                    key={`w-${d}`}
                    type="button"
                    className={cn(
                      "flex size-10 items-center justify-center rounded-lg border text-sm font-bold",
                      waiterFlow.digits.endsWith(d)
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-muted bg-white",
                    )}
                    onClick={() =>
                      setFlow({
                        ...waiterFlow,
                        digits:
                          waiterFlow.digits.length >= 4
                            ? d
                            : `${waiterFlow.digits}${d}`,
                      })
                    }
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  className="flex size-10 items-center justify-center rounded-lg border border-muted bg-white text-xs font-semibold uppercase"
                  onClick={() =>
                    setFlow({
                      ...waiterFlow,
                      digits: waiterFlow.digits.slice(0, -1),
                    })
                  }
                >
                  ⌫
                </button>
              </div>
              <Button
                className="w-full rounded-xl py-6 text-lg font-bold"
                disabled={!waiterFlow.digits}
                type="button"
                onClick={() =>
                  finishHandoff(
                    waiterFlow.order,
                    `Waiter #${waiterFlow.digits || "?"}`,
                  )
                }
              >
                Confirm Handoff — Waiter #
                {waiterFlow.digits || "?"}
              </Button>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!deliveryFlow}
        onOpenChange={(open) => {
          if (!open) {
            closeFlow();
          }
        }}
      >
        <DialogContent className="max-w-lg border-teal-600/60 sm:max-w-lg">
          {deliveryFlow ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-3">
                  <DialogTitle className="text-xl font-bold">
                    {formatOrderRef(deliveryFlow.order.displayRef)}
                  </DialogTitle>
                  <span className="rounded-full bg-teal-600 px-3 py-0.5 text-xs font-semibold text-white">
                    Delivery
                  </span>
                </div>
              </DialogHeader>
              <div className="text-center">
                <p className="text-xl font-bold">Assign Delivery Partner</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Select an available partner to dispatch this order.
                </p>
              </div>
              <Select
                value={deliveryFlow.partnerId}
                onValueChange={(value) =>
                  setFlow({ ...deliveryFlow, partnerId: value })
                }
              >
                <SelectTrigger className="rounded-xl border-teal-600 bg-[#FFF6EA] py-8 text-base">
                  <SelectValue placeholder="Partner" />
                </SelectTrigger>
                <SelectContent>
                  {MOCK_DELIVERY_PARTNERS.map((partner) => (
                    <SelectItem key={partner.id} value={partner.id}>
                      {partner.name} — {partner.partnerCode}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Available partners
              </p>
              <div className="grid gap-3">
                {MOCK_DELIVERY_PARTNERS.map((partner) => {
                  const activeSel = partner.id === deliveryFlow.partnerId;
                  return (
                    <button
                      key={partner.id}
                      type="button"
                      onClick={() =>
                        setFlow({ ...deliveryFlow, partnerId: partner.id })
                      }
                      className={cn(
                        "flex flex-wrap items-center gap-4 rounded-xl border px-4 py-3 text-left transition",
                        activeSel
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-[#E5DAC8] bg-[#FAF4E8]",
                      )}
                    >
                      <span className="flex size-11 items-center justify-center rounded-full bg-white/30 text-lg font-semibold">
                        {partner.initial}
                      </span>
                      <span className="flex-1">
                        <span className="font-bold">{partner.name}</span>
                        <span className="ml-2 text-sm opacity-80">
                          {partner.partnerCode}
                        </span>
                        <span className="mt-1 block text-xs">
                          ETA {partner.etaMinutes} min ✓
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <Button
                className="w-full rounded-xl py-7 text-lg font-bold"
                type="button"
                onClick={() => {
                  const partner = MOCK_DELIVERY_PARTNERS.find(
                    (entry) => entry.id === deliveryFlow.partnerId,
                  );
                  finishHandoff(
                    deliveryFlow.order,
                    partner ? `Delivery (${partner.name})` : "Delivery",
                  );
                }}
              >
                Assign & Dispatch —{" "}
                {
                  MOCK_DELIVERY_PARTNERS.find(
                    (entry) => entry.id === deliveryFlow.partnerId,
                  )?.name
                }
              </Button>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
