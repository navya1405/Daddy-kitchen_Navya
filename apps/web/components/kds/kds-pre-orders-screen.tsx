"use client";

import { useMemo } from "react";

import type { KdsOrderCardDto, KdsPreorderPlanningDto } from "@repo/shared";

import { Button } from "@/components/ui/button";
import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";
import { useKdsList } from "@/hooks/kds/use-kds-list";

function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

function slotLabel(iso: string | null) {
  if (!iso) return "Unscheduled";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unscheduled";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function dateTimeLabel(iso: string | null) {
  if (!iso) return "Unscheduled";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unscheduled";
  return date.toLocaleString(undefined, {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });
}

function groupBySlot(orders: KdsOrderCardDto[]) {
  const groups = new Map<string, KdsOrderCardDto[]>();
  for (const order of orders) {
    const key = slotLabel(order.scheduledFor);
    const list = groups.get(key) ?? [];
    list.push(order);
    groups.set(key, list);
  }
  return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
}

export function KdsPreOrdersScreen() {
  const query = useKdsList({ station: "kitchen", view: "preorders" });

  const orders = useMemo(() => query.data?.orders ?? [], [query.data]);
  const grouped = useMemo(() => groupBySlot(orders), [orders]);
  const planning = query.data?.preorderPlanning;
  const totalCovers =
    planning?.totalItemQuantity ??
    orders.reduce(
      (sum, order) => sum + order.items.reduce((s, i) => s + i.quantity, 0),
      0,
    );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8CAB5] bg-[#F0E4D4] px-4 py-3 md:px-8">
        <p className="text-sm font-bold text-teal-800">
          {query.data?.outlet.name ?? "Pre-Orders"} · Planning view
        </p>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-muted-foreground">
            Read-only · Planning view
          </span>
          <span className="font-bold text-teal-700">
            {totalCovers} covers booked
          </span>
        </div>
      </div>

      {query.isError ? (
        <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive md:mx-8">
          <span>
            {query.error instanceof Error
              ? query.error.message
              : "Could not load pre-orders."}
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

      <div className="space-y-6 px-4 py-6 md:px-8 md:py-8">
        {query.isLoading ? (
          <CardListSkeleton count={3} height="h-32" className="mt-4" />
        ) : null}

        {!query.isLoading && grouped.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No pre-orders scheduled.
          </p>
        ) : null}

        {planning ? <PlanningSummary planning={planning} /> : null}

        {grouped.map(([slot, slotOrders]) => (
          <section key={slot} className="overflow-hidden rounded-2xl shadow-sm">
            <header className="flex flex-wrap items-center justify-between gap-2 bg-[#E9DDCF] px-4 py-2">
              <p className="text-sm font-bold text-teal-700">{slot}</p>
              <p className="text-xs text-muted-foreground">
                {slotOrders.length} orders
              </p>
            </header>
            <div className="flex flex-wrap gap-3 bg-transparent p-3">
              {slotOrders.map((order) => (
                <article
                  key={order.id}
                  className="min-w-[260px] max-w-[300px] flex-1 rounded-xl border bg-white px-4 py-4 shadow-sm"
                  style={{ borderTopWidth: "4px", borderTopColor: "#0f766e" }}
                >
                  <div className="border-b pb-2">
                    <p className="text-base font-bold">
                      {formatOrderRef(order.displayReference)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {order.customerName}
                    </p>
                  </div>
                  <ul className="mt-3 space-y-1 text-sm">
                    {order.items.map((item) => (
                      <li key={item.id}>
                        <span className="font-semibold">{item.quantity}x</span>{" "}
                        {item.name}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function PlanningSummary({ planning }: { planning: KdsPreorderPlanningDto }) {
  const topProducts = planning.productQuantities.slice(0, 8);

  return (
    <section className="grid gap-4 lg:grid-cols-[1fr_1fr_1.2fr]">
      <div className="rounded-2xl border bg-white p-4 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Preorder load
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <MetricCard label="Bookings" value={planning.totalPreorderCount} />
          <MetricCard label="Items" value={planning.totalItemQuantity} />
        </div>
        <div className="mt-4 space-y-2">
          {planning.brandBreakdown.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active bookings.</p>
          ) : null}
          {planning.brandBreakdown.map((brand) => (
            <div
              key={brand.brandId}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface-warm px-3 py-2 text-sm"
            >
              <div>
                <p className="font-semibold">{brand.brandName}</p>
                <p className="text-xs text-muted-foreground">
                  {brand.orderCount} bookings
                </p>
              </div>
              <p className="font-bold text-teal-700">{brand.itemQuantity}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border bg-white p-4 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Product quantities
        </p>
        <div className="mt-4 space-y-2">
          {topProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No prep quantities yet.
            </p>
          ) : null}
          {topProducts.map((product) => (
            <div
              key={`${product.menuItemId ?? product.name}:${product.brandName}`}
              className="flex items-start justify-between gap-3 border-b pb-2 last:border-0 last:pb-0"
            >
              <div>
                <p className="text-sm font-semibold">{product.name}</p>
                <p className="text-xs text-muted-foreground">
                  {product.brandName}
                </p>
              </div>
              <p className="text-sm font-bold">{product.quantity}x</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border bg-white p-4 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Fulfilment schedule
        </p>
        <div className="mt-4 space-y-2">
          {planning.fulfillmentSchedule.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No scheduled windows.
            </p>
          ) : null}
          {planning.fulfillmentSchedule.map((slot) => (
            <div
              key={slot.scheduledFor ?? "unscheduled"}
              className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-xl border px-3 py-2 text-sm"
            >
              <p className="font-semibold">
                {dateTimeLabel(slot.scheduledFor)}
              </p>
              <p className="text-muted-foreground">{slot.orderCount} orders</p>
              <p className="font-bold text-teal-700">
                {slot.itemQuantity} items
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-teal-50 px-3 py-3 ring-1 ring-teal-600/10">
      <p className="text-2xl font-bold text-teal-800">{value}</p>
      <p className="text-xs font-semibold text-teal-700">{label}</p>
    </div>
  );
}
