"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { KdsCollectBalanceDialog } from "@/components/kds/kds-collect-balance-dialog";
import {
  COUNTER_PREORDER_ROWS,
  COUNTER_PREORDER_STATS,
  COUNTER_READY_ORDERS,
  type CounterPreorderRow,
  type CounterReadyOrder,
  formatGbp,
} from "@/components/kds/kds-counter-mock-data";
import { formatOrderRef } from "@/components/kds/kds-mock-data";

type CounterTab = "ready" | "preorders" | "inprogress" | "walkin" | "history";

const TABS: { id: CounterTab; label: string }[] = [
  { id: "ready", label: `Ready now · ${COUNTER_READY_ORDERS.length}` },
  {
    id: "preorders",
    label: `Pre-orders today · ${COUNTER_PREORDER_STATS.totalToday}`,
  },
  { id: "inprogress", label: "In progress · 12" },
  { id: "walkin", label: "Walk-in ready" },
  { id: "history", label: "History" },
];

function readyPrimaryAction(order: CounterReadyOrder) {
  const hasBalance = (order.balanceMinor ?? 0) > 0;
  if (hasBalance) {
    return { label: "Collect balance →", action: "balance" as const };
  }
  if (order.kind === "pre-order") {
    return { label: "Hand over", action: "handover" as const };
  }
  return { label: "Mark collected", action: "collected" as const };
}

export function KdsCounterScreen() {
  const [tab, setTab] = useState<CounterTab>("ready");
  const [query, setQuery] = useState("");
  const [collectOpen, setCollectOpen] = useState(false);
  const [collectTarget, setCollectTarget] = useState<CounterReadyOrder | null>(
    null,
  );
  const [collectSubtitle, setCollectSubtitle] = useState("");

  const filteredReady = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTER_READY_ORDERS;
    return COUNTER_READY_ORDERS.filter(
      (o) =>
        o.displayRef.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q),
    );
  }, [query]);

  const filteredPreorders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTER_PREORDER_ROWS;
    return COUNTER_PREORDER_ROWS.filter(
      (r) =>
        r.displayRef.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q),
    );
  }, [query]);

  function preorderRowMeta(row: CounterPreorderRow) {
    if (row.statusTone === "paid") {
      return { label: "Paid", className: "bg-emerald-100 text-emerald-900" };
    }
    if (row.statusTone === "balance") {
      return {
        label: row.balanceMinor ? `Balance ${formatGbp(row.balanceMinor)}` : "Balance",
        className: "bg-orange-100 text-orange-900",
      };
    }
    return { label: "Preparing", className: "bg-amber-100 text-amber-900" };
  }

  function preorderButton(row: CounterPreorderRow) {
    if (row.statusTone === "preparing") {
      return (
        <Button
          type="button"
          disabled
          className="h-10 min-w-[8.5rem] rounded-xl bg-muted font-bold text-muted-foreground"
        >
          Not ready
        </Button>
      );
    }
    if (row.statusTone === "balance" && row.balanceMinor) {
      return (
        <Button
          type="button"
          className="h-10 min-w-[8.5rem] rounded-xl bg-sky-500 font-bold text-white hover:bg-sky-600"
          onClick={() => {
            setCollectSubtitle(`${row.paySetup} pre-order · ${row.slotLabel}`);
            setCollectTarget({
              id: row.id,
              displayRef: row.displayRef,
              kind: "pre-order",
              customerName: row.customerName,
              readyMinutesAgo: 0,
              balanceMinor: row.balanceMinor,
              slotLabel: row.slotLabel,
              items: [],
            });
            setCollectOpen(true);
          }}
        >
          Collect balance →
        </Button>
      );
    }
    return (
      <Button
        type="button"
        className="h-10 min-w-[8.5rem] rounded-xl bg-sky-500 font-bold text-white hover:bg-sky-600"
      >
        Hand over
      </Button>
    );
  }

  return (
    <div className="min-h-[calc(100vh-6rem)] bg-surface-warm px-4 py-5 md:px-8">
      <div className="relative mx-auto max-w-6xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order ID or customer name…"
            className="h-12 rounded-2xl border-[#E0D7C8] bg-white pl-11 text-sm font-medium shadow-sm"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:text-[0.8125rem]",
                  active
                    ? "bg-sky-500 text-white shadow-sm"
                    : "border border-[#D9CFC0] bg-white text-foreground hover:bg-muted/30",
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === "ready" ? (
          <>
            <p className="mt-4 text-sm font-semibold text-muted-foreground">
              {filteredReady.length} orders awaiting collection · sorted oldest first
            </p>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredReady.map((order) => {
                const primary = readyPrimaryAction(order);
                const hasBalance = (order.balanceMinor ?? 0) > 0;
                return (
                  <li
                    key={order.id}
                    className="flex flex-col rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-sm ring-1 ring-sky-100/60"
                  >
                    <div className="border-t-4 border-sky-400 pt-1">
                      <p className="text-xl font-black tracking-tight text-foreground">
                        {formatOrderRef(order.displayRef)}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-muted-foreground">
                        {order.kind === "pickup" ? "Pickup" : "Pre-order"} ·{" "}
                        {order.customerName} · Ready {order.readyMinutesAgo}m ago
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-sky-900">
                        {order.kind === "pickup" ? "Pickup" : "Pre-order"}
                      </span>
                      {order.paidTotalMinor != null && !hasBalance ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-emerald-900">
                          Paid {formatGbp(order.paidTotalMinor)}
                        </span>
                      ) : null}
                      {order.advancePayLabel && !hasBalance ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[0.65rem] font-bold text-emerald-900 ring-1 ring-emerald-200">
                          {order.advancePayLabel}
                        </span>
                      ) : null}
                      {hasBalance ? (
                        <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[0.65rem] font-bold text-orange-950">
                          Balance {formatGbp(order.balanceMinor!)}
                        </span>
                      ) : null}
                    </div>
                    <ul className="mt-3 space-y-1 text-sm font-medium text-foreground">
                      {order.items.map((line, i) => (
                        <li key={i}>
                          {line.qty}× {line.name}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex-1" />
                    <Button
                      type="button"
                      className="mt-2 h-11 w-full rounded-xl bg-sky-500 text-sm font-bold text-white hover:bg-sky-600"
                      onClick={() => {
                        if (primary.action === "balance" && order.balanceMinor) {
                          setCollectSubtitle(
                            `${order.kind === "pickup" ? "Pickup" : "Pay-later pre-order"} · Ready ${order.readyMinutesAgo}m ago`,
                          );
                          setCollectTarget(order);
                          setCollectOpen(true);
                        }
                      }}
                    >
                      {primary.label}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}

        {tab === "preorders" ? (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Today&apos;s pre-orders
                </p>
                <p className="mt-2 text-3xl font-black tabular-nums">
                  {COUNTER_PREORDER_STATS.totalToday}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Collected
                </p>
                <p className="mt-2 text-3xl font-black tabular-nums">
                  {COUNTER_PREORDER_STATS.collected}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Awaiting
                </p>
                <p className="mt-2 text-3xl font-black tabular-nums">
                  {COUNTER_PREORDER_STATS.awaiting}
                </p>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">
                  {COUNTER_PREORDER_STATS.preparingNote}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Balance due
                </p>
                <p className="mt-2 text-3xl font-black tabular-nums">
                  {formatGbp(COUNTER_PREORDER_STATS.balanceDueMinor)}
                </p>
              </div>
            </div>

            <h2 className="mt-8 text-lg font-black tracking-tight text-foreground">
              Awaiting collection — sorted by slot time
            </h2>
            <ul className="mt-3 space-y-2">
              {filteredPreorders.map((row) => {
                const meta = preorderRowMeta(row);
                return (
                  <li
                    key={row.id}
                    className="flex flex-col gap-3 rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-lg font-black text-foreground">
                        {formatOrderRef(row.displayRef)}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-foreground">{row.customerName}</p>
                      <p className="mt-1 text-xs font-semibold text-muted-foreground">
                        {row.slotLabel} · {row.paySetup} · {row.paySubtitle}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wide",
                          meta.className,
                        )}
                      >
                        {meta.label}
                      </span>
                      {preorderButton(row)}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-6 text-center text-[0.65rem] font-medium text-muted-foreground">
              FR-44, FR-46, FR-48 — reconfirmation and balance collection at handover, both
              pre-order modes.
            </p>
          </>
        ) : null}

        {tab === "inprogress" || tab === "walkin" || tab === "history" ? (
          <div className="mt-10 rounded-3xl border border-dashed border-[#D9CFC0] bg-white/60 px-6 py-16 text-center">
            <p className="text-lg font-bold text-foreground">Demo view</p>
            <p className="mt-2 text-sm font-medium text-muted-foreground">
              This tab matches the live counter flow; wire your queue when the API is ready.
            </p>
          </div>
        ) : null}
      </div>

      {collectTarget && collectTarget.balanceMinor ? (
        <KdsCollectBalanceDialog
          open={collectOpen}
          onOpenChange={(o) => {
            setCollectOpen(o);
            if (!o) {
              setCollectTarget(null);
              setCollectSubtitle("");
            }
          }}
          displayRef={collectTarget.displayRef}
          customerName={collectTarget.customerName}
          slotLine={collectSubtitle || "Pay-later pre-order"}
          balanceMinor={collectTarget.balanceMinor}
        />
      ) : null}

      <p className="mx-auto mt-10 max-w-3xl text-center text-[0.65rem] font-medium text-muted-foreground/90">
        On successful charge, order status → Delivered · SMS/email receipt fires · audit entry
        written (FR-68, FR-69, FR-168)
      </p>
    </div>
  );
}
