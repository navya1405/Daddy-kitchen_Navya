"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/money";

import type { KdsOrderCardDto } from "@repo/shared";

import { KdsCollectBalanceDialog } from "@/components/kds/kds-collect-balance-dialog";
import { KdsOrderDetailSheet } from "@/components/kds/kds-order-detail-sheet";
import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";
import { useKdsList } from "@/hooks/kds/use-kds-list";
import { useHandoverKdsOrder } from "@/hooks/kds/use-kds-counter-actions";

type CounterTab = "ready" | "preorders" | "in-progress" | "history";

const TABS: { id: CounterTab; label: string }[] = [
  { id: "ready", label: "Ready now" },
  { id: "preorders", label: "Pre-orders today" },
  { id: "in-progress", label: "In progress" },
  { id: "history", label: "History" },
];

function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

function minutesSince(iso: string | null): number {
  if (!iso) return 0;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.round((Date.now() - ts) / 60_000));
}

function slotLabel(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function KdsCounterScreen() {
  const [tab, setTab] = useState<CounterTab>("ready");
  const [search, setSearch] = useState("");
  const [collectTarget, setCollectTarget] = useState<KdsOrderCardDto | null>(
    null,
  );
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);

  const query = useKdsList({ station: "counter", view: tab, search });
  const handover = useHandoverKdsOrder();

  const orders = useMemo(() => query.data?.orders ?? [], [query.data]);
  const balanceDueTotal = useMemo(
    () => orders.reduce((sum, o) => sum + o.balanceDueMinor, 0),
    [orders],
  );

  function onCollectClick(order: KdsOrderCardDto) {
    setCollectTarget(order);
  }

  function onHandoverClick(order: KdsOrderCardDto) {
    handover.mutate({ orderId: order.id, body: {} });
  }

  function onOpenDetail(order: KdsOrderCardDto) {
    setDetailOrderId(order.id);
  }

  return (
    <div className="min-h-[calc(100vh-6rem)] bg-surface-warm px-4 py-5 md:px-8">
      <div className="relative mx-auto max-w-6xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order ID or customer name…"
            className="h-12 rounded-2xl border-[#E0D7C8] bg-white pl-11 text-sm font-medium shadow-sm"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = tab === t.id;
            const count = tab === t.id ? query.data?.summary.total : undefined;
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
                {count != null ? ` · ${count}` : ""}
              </button>
            );
          })}
        </div>

        {query.isError ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <span>
              {query.error instanceof Error
                ? query.error.message
                : "Could not load orders."}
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

        {tab === "ready" ? (
          <ReadyList
            orders={orders}
            loading={query.isLoading}
            onCollect={onCollectClick}
            onHandover={onHandoverClick}
            onOpenDetail={onOpenDetail}
            handoverPendingId={
              handover.isPending ? handover.variables?.orderId : undefined
            }
          />
        ) : null}

        {tab === "preorders" ? (
          <PreOrdersList
            orders={orders}
            loading={query.isLoading}
            onCollect={onCollectClick}
            onHandover={onHandoverClick}
            onOpenDetail={onOpenDetail}
            balanceDueTotal={balanceDueTotal}
            preOrdersCount={query.data?.summary.preordersToday}
            handoverPendingId={
              handover.isPending ? handover.variables?.orderId : undefined
            }
          />
        ) : null}

        {tab === "in-progress" || tab === "history" ? (
          <GenericList
            orders={orders}
            loading={query.isLoading}
            onOpenDetail={onOpenDetail}
          />
        ) : null}
      </div>

      {collectTarget ? (
        <KdsCollectBalanceDialog
          open={!!collectTarget}
          onOpenChange={(open) => {
            if (!open) setCollectTarget(null);
          }}
          orderId={collectTarget.id}
          displayRef={collectTarget.displayReference}
          customerName={collectTarget.customerName}
          slotLine={
            collectTarget.timing === "pre-order"
              ? `Pre-order · ${slotLabel(collectTarget.scheduledFor) || "today"}`
              : "Pickup"
          }
          balanceMinor={collectTarget.balanceDueMinor}
          currencyCode={collectTarget.currencyCode}
        />
      ) : null}

      <KdsOrderDetailSheet
        orderId={detailOrderId}
        open={!!detailOrderId}
        onOpenChange={(open) => {
          if (!open) setDetailOrderId(null);
        }}
      />
    </div>
  );
}

function ReadyList({
  orders,
  loading,
  onCollect,
  onHandover,
  onOpenDetail,
  handoverPendingId,
}: {
  orders: KdsOrderCardDto[];
  loading: boolean;
  onCollect: (order: KdsOrderCardDto) => void;
  onHandover: (order: KdsOrderCardDto) => void;
  onOpenDetail: (order: KdsOrderCardDto) => void;
  handoverPendingId?: string;
}) {
  if (loading) {
    return <CardListSkeleton count={3} height="h-36" className="mt-6" />;
  }
  if (orders.length === 0) {
    return (
      <p className="mt-6 text-sm text-muted-foreground">
        No orders awaiting collection.
      </p>
    );
  }
  return (
    <>
      <p className="mt-4 text-sm font-semibold text-muted-foreground">
        {orders.length} orders awaiting collection · sorted oldest first
      </p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {orders.map((order) => {
          const hasBalance = order.balanceDueMinor > 0;
          const minsReady = minutesSince(order.readyAt);
          return (
            <li
              key={order.id}
              role="button"
              tabIndex={0}
              onClick={() => onOpenDetail(order)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenDetail(order);
                }
              }}
              className="flex cursor-pointer flex-col rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-sm ring-1 ring-sky-100/60 transition hover:ring-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <div className="border-t-4 border-sky-400 pt-1">
                <p className="text-xl font-black tracking-tight text-foreground">
                  {formatOrderRef(order.displayReference)}
                </p>
                <p className="mt-1 text-sm font-semibold text-muted-foreground">
                  {order.timing === "pre-order" ? "Pre-order" : "Pickup"} ·{" "}
                  {order.customerName} · Ready {minsReady}m ago
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-sky-900">
                  {order.timing === "pre-order" ? "Pre-order" : "Pickup"}
                </span>
                {!hasBalance ? (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-emerald-900">
                    Paid{" "}
                    {formatMoney(order.paidMinor, order.currencyCode, "en-GB")}
                  </span>
                ) : (
                  <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[0.65rem] font-bold text-orange-950">
                    Balance{" "}
                    {formatMoney(
                      order.balanceDueMinor,
                      order.currencyCode,
                      "en-GB",
                    )}
                  </span>
                )}
              </div>
              <ul className="mt-3 space-y-1 text-sm font-medium text-foreground">
                {order.items.map((line) => (
                  <li key={line.id}>
                    {line.quantity}× {line.name}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex-1" />
              {hasBalance ? (
                <Button
                  type="button"
                  className="mt-2 h-11 w-full rounded-xl bg-sky-500 text-sm font-bold text-white hover:bg-sky-600"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCollect(order);
                  }}
                >
                  Collect balance →
                </Button>
              ) : (
                <Button
                  type="button"
                  className="mt-2 h-11 w-full rounded-xl bg-sky-500 text-sm font-bold text-white hover:bg-sky-600"
                  disabled={handoverPendingId === order.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onHandover(order);
                  }}
                >
                  {handoverPendingId === order.id
                    ? "Handing over…"
                    : "Hand over"}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function PreOrdersList({
  orders,
  loading,
  onCollect,
  onHandover,
  onOpenDetail,
  balanceDueTotal,
  preOrdersCount,
  handoverPendingId,
}: {
  orders: KdsOrderCardDto[];
  loading: boolean;
  onCollect: (order: KdsOrderCardDto) => void;
  onHandover: (order: KdsOrderCardDto) => void;
  onOpenDetail: (order: KdsOrderCardDto) => void;
  balanceDueTotal: number;
  preOrdersCount?: number;
  handoverPendingId?: string;
}) {
  if (loading) {
    return <CardListSkeleton count={3} height="h-36" className="mt-6" />;
  }
  const currency = orders[0]?.currencyCode ?? "GBP";

  return (
    <>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Today's pre-orders"
          value={String(preOrdersCount ?? orders.length)}
        />
        <StatCard
          label="Balance due"
          value={formatMoney(balanceDueTotal, currency, "en-GB")}
        />
        <StatCard
          label="Ready"
          value={String(orders.filter((o) => o.status === "ready").length)}
        />
      </div>

      <h2 className="mt-8 text-lg font-black tracking-tight text-foreground">
        Awaiting collection — sorted by slot time
      </h2>
      <ul className="mt-3 space-y-2">
        {orders.map((row) => {
          const hasBalance = row.balanceDueMinor > 0;
          const isReady = row.status === "ready";
          return (
            <li
              key={row.id}
              role="button"
              tabIndex={0}
              onClick={() => onOpenDetail(row)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenDetail(row);
                }
              }}
              className="flex cursor-pointer flex-col gap-3 rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-sm transition hover:border-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-lg font-black text-foreground">
                  {formatOrderRef(row.displayReference)}
                </p>
                <p className="mt-0.5 text-sm font-bold text-foreground">
                  {row.customerName}
                </p>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">
                  {slotLabel(row.scheduledFor)} ·{" "}
                  {hasBalance
                    ? `Balance ${formatMoney(row.balanceDueMinor, row.currencyCode, "en-GB")}`
                    : "Paid"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wide",
                    hasBalance
                      ? "bg-orange-100 text-orange-900"
                      : isReady
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-amber-100 text-amber-900",
                  )}
                >
                  {hasBalance ? "Balance" : isReady ? "Ready" : "Preparing"}
                </span>
                {!isReady ? (
                  <Button
                    type="button"
                    disabled
                    className="h-10 min-w-[8.5rem] rounded-xl bg-muted font-bold text-muted-foreground"
                  >
                    Not ready
                  </Button>
                ) : hasBalance ? (
                  <Button
                    type="button"
                    className="h-10 min-w-[8.5rem] rounded-xl bg-sky-500 font-bold text-white hover:bg-sky-600"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCollect(row);
                    }}
                  >
                    Collect balance →
                  </Button>
                ) : (
                  <Button
                    type="button"
                    className="h-10 min-w-[8.5rem] rounded-xl bg-sky-500 font-bold text-white hover:bg-sky-600"
                    disabled={handoverPendingId === row.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onHandover(row);
                    }}
                  >
                    {handoverPendingId === row.id
                      ? "Handing over…"
                      : "Hand over"}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
        {orders.length === 0 ? (
          <li className="text-sm text-muted-foreground">
            No pre-orders for today.
          </li>
        ) : null}
      </ul>
    </>
  );
}

function GenericList({
  orders,
  loading,
  onOpenDetail,
}: {
  orders: KdsOrderCardDto[];
  loading: boolean;
  onOpenDetail: (order: KdsOrderCardDto) => void;
}) {
  if (loading) {
    return <CardListSkeleton count={3} height="h-36" className="mt-6" />;
  }
  if (orders.length === 0) {
    return (
      <p className="mt-6 text-sm text-muted-foreground">No orders to show.</p>
    );
  }
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {orders.map((order) => (
        <li
          key={order.id}
          role="button"
          tabIndex={0}
          onClick={() => onOpenDetail(order)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpenDetail(order);
            }
          }}
          className="cursor-pointer rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-sm transition hover:border-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <p className="text-lg font-black">
            {formatOrderRef(order.displayReference)}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {order.customerName} · {order.status} · {order.timing}
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {order.items.map((line) => (
              <li key={line.id}>
                {line.quantity}× {line.name}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#E4D9C8] bg-white p-4 shadow-xs">
      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 text-3xl font-black tabular-nums">{value}</p>
    </div>
  );
}
