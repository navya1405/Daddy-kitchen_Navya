"use client";

import Link from "next/link";
import { CheckIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

import { KdsBackCompletedLink } from "@/components/kds/kds-main-chrome";
import { KDS_BASE_PATH } from "@/components/kds/kds-routes";
import { useKdsOrder } from "@/hooks/kds/use-kds-order";

type Props = {
  slug: string;
};

function formatClock(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function elapsedLabel(fromIso: string | null, toIso: string | null) {
  if (!fromIso || !toIso) return "—";
  const f = new Date(fromIso).getTime();
  const t = new Date(toIso).getTime();
  if (Number.isNaN(f) || Number.isNaN(t)) return "—";
  const sec = Math.max(0, Math.round((t - f) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function KdsCompletedDetailScreen({ slug }: Props) {
  const query = useKdsOrder(slug);
  const order = query.data;

  if (query.isLoading) {
    return (
      <div className="px-4 py-12 md:px-8">
        <KdsBackCompletedLink />
        <p className="mx-auto mt-10 max-w-lg text-center text-sm text-muted-foreground">
          Loading order…
        </p>
      </div>
    );
  }

  if (query.isError || !order) {
    return (
      <div className="px-4 py-12 md:px-8">
        <KdsBackCompletedLink />
        <div className="mx-auto mt-10 max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold">Order not found</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {query.error instanceof Error
              ? query.error.message
              : "The order could not be loaded."}
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link href={`${KDS_BASE_PATH}/completed`}>
              ← Back to Completed Log
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const totalQty = order.items.reduce((sum, line) => sum + line.quantity, 0);
  const itemSummary = order.items
    .map((line) => `${line.quantity}× ${line.name}`)
    .join(" · ");

  return (
    <div className="px-4 pb-16 pt-6 md:px-8 md:pb-24">
      <KdsBackCompletedLink />

      <div className="mx-auto mt-8 grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold">
                {order.displayReference.startsWith("#")
                  ? order.displayReference
                  : `#${order.displayReference}`}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                <CheckIcon className="size-3.5" />
                {order.status}
              </span>
            </div>
            <dl className="mt-4 grid gap-2 text-sm text-muted-foreground">
              <div className="flex flex-wrap gap-2">
                <dt className="font-semibold text-foreground">Placed:</dt>
                <dd>{formatClock(order.placedAt)}</dd>
              </div>
              <div className="flex flex-wrap gap-2">
                <dt className="font-semibold text-foreground">Ready:</dt>
                <dd>{formatClock(order.readyAt)}</dd>
              </div>
              <div className="flex flex-wrap gap-2">
                <dt className="font-semibold text-foreground">Elapsed:</dt>
                <dd className="font-bold text-emerald-700 tabular-nums">
                  {elapsedLabel(order.confirmedAt, order.readyAt)}
                </dd>
              </div>
              <div className="flex flex-wrap gap-2">
                <dt className="font-semibold text-foreground">Fulfillment:</dt>
                <dd className="text-foreground capitalize">
                  {order.fulfillmentType}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Order Items ({totalQty})
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {order.items.map((line) => (
                <li key={line.id} className="flex items-baseline gap-2">
                  <span className="font-bold">{line.quantity}×</span>
                  <span className="flex-1">{line.name}</span>
                  <span className="text-xs capitalize text-muted-foreground">
                    {line.status}
                  </span>
                </li>
              ))}
            </ul>
            {order.customer.note ? (
              <p className="mt-3 text-sm font-medium leading-relaxed text-primary">
                Note: {order.customer.note}
              </p>
            ) : null}
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Customer
            </p>
            <dl className="mt-3 grid gap-2 text-sm">
              {[
                ["Name", order.customer.name || "—"],
                ["Phone", order.customer.phone ?? "—"],
                ["Email", order.customer.email ?? "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {order.deliveryAddress ? (
            <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
              <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Delivery address
              </p>
              <p className="mt-3 text-sm">
                {[
                  order.deliveryAddress.line1,
                  order.deliveryAddress.line2,
                  order.deliveryAddress.city,
                  order.deliveryAddress.postalCode,
                ]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </p>
              {order.deliveryAddress.instructions ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {order.deliveryAddress.instructions}
                </p>
              ) : null}
            </section>
          ) : null}
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Order Timeline
            </p>
            <ul className="relative mt-4 space-y-4 border-l border-dashed border-border ps-6 text-sm">
              {order.statusLogs.map((entry) => (
                <li key={entry.id} className="relative">
                  <span className="absolute -left-[27px] top-2 size-2.5 rounded-full bg-emerald-500" />
                  <p className="font-bold tabular-nums">
                    {formatClock(entry.createdAt)}
                  </p>
                  <p className="text-muted-foreground capitalize">
                    {entry.status.replace(/_/g, " ")}
                    {entry.note ? ` — ${entry.note}` : ""}
                  </p>
                </li>
              ))}
              {order.statusLogs.length === 0 ? (
                <li className="text-muted-foreground">
                  No status updates recorded.
                </li>
              ) : null}
            </ul>
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Payment
            </p>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Total</dt>
                <dd className="font-bold">
                  {formatMoney(order.totalMinor, order.currencyCode, "en-GB")}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Paid</dt>
                <dd className="font-bold text-emerald-700">
                  {formatMoney(order.paidMinor, order.currencyCode, "en-GB")}
                </dd>
              </div>
              {order.balanceDueMinor > 0 ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Balance due</dt>
                  <dd className="font-bold text-orange-700">
                    {formatMoney(
                      order.balanceDueMinor,
                      order.currencyCode,
                      "en-GB",
                    )}
                  </dd>
                </div>
              ) : null}
            </dl>
            {order.payments.length > 0 ? (
              <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                {order.payments.map((p) => (
                  <li key={p.id}>
                    {formatMoney(p.amountMinor, p.currencyCode, "en-GB")} ·{" "}
                    {p.type} · {p.status}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {order.deliveryAssignment ? (
            <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
              <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Delivery
              </p>
              <dl className="mt-3 grid gap-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="font-semibold capitalize">
                    {order.deliveryAssignment.status.replace(/_/g, " ")}
                  </dd>
                </div>
                {order.deliveryAssignment.notes ? (
                  <p className="text-xs text-muted-foreground">
                    {order.deliveryAssignment.notes}
                  </p>
                ) : null}
              </dl>
            </section>
          ) : null}

          <p className="text-xs text-muted-foreground">
            Order summary · {itemSummary}
          </p>

          <Button
            asChild
            className="w-full rounded-2xl border-[#DDD3C5] bg-[#F3EBDD] py-8 text-lg font-semibold hover:bg-[#EDE4D4]"
            variant="secondary"
          >
            <Link href={`${KDS_BASE_PATH}/completed`}>
              ← Back to Completed Log
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
