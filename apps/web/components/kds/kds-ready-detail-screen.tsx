"use client";

import Link from "next/link";
import { CheckIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { KdsBackReadyLink } from "@/components/kds/kds-back-ready-link";
import { KdsOrderDetailSkeleton } from "@/components/kds/kds-order-detail-skeleton";
import { useKdsOrder } from "@/hooks/kds/use-kds-order";
import { formatMoney } from "@/lib/money";

type Props = {
  orderId: string;
};

function formatClock(iso: string | null): string {
  if (!iso) return "--";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "--";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function elapsedLabel(fromIso: string | null, toIso: string | null) {
  if (!fromIso || !toIso) return "--";
  const f = new Date(fromIso).getTime();
  const t = new Date(toIso).getTime();
  if (Number.isNaN(f) || Number.isNaN(t)) return "--";
  const sec = Math.max(0, Math.round((t - f) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function KdsReadyDetailScreen({ orderId }: Props) {
  const query = useKdsOrder(orderId);
  const order = query.data;

  if (query.isLoading) {
    return (
      <div>
        <div className="px-4 pt-4 md:px-8">
          <KdsBackReadyLink />
        </div>
        <KdsOrderDetailSkeleton />
      </div>
    );
  }

  if (query.isError || !order) {
    return (
      <div className="px-4 py-12 md:px-8">
        <KdsBackReadyLink />
        <div className="mx-auto mt-10 max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold">Order not found</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {query.error instanceof Error
              ? query.error.message
              : "The order could not be loaded."}
          </p>
          <Button asChild className="mt-6 rounded-full text-primary-foreground">
            <Link href="/kds/ready">Back to Ready Handoff</Link>
          </Button>
        </div>
      </div>
    );
  }

  const totalQty = order.items.reduce((sum, line) => sum + line.quantity, 0);
  const itemSummary = order.items
    .map((line) => `${line.quantity}x ${line.name}`)
    .join(" / ");

  return (
    <div className="px-4 pb-16 pt-6 md:px-8 md:pb-24">
      <KdsBackReadyLink />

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
                Ready for handoff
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
                <dt className="font-semibold text-foreground">Prep time:</dt>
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
            <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Order Items ({totalQty})
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {order.items.map((line) => (
                <li key={line.id} className="flex items-baseline gap-2">
                  <span className="font-bold">{line.quantity}x</span>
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
            <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Customer
            </p>
            <dl className="mt-3 grid gap-2 text-sm">
              {[
                ["Name", order.customer.name || "--"],
                ["Phone", order.customer.phone ?? "--"],
                ["Email", order.customer.email ?? "--"],
              ].map(([key, value]) => (
                <div key={key} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{key}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {order.deliveryAddress ? (
            <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
              <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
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
                  .join(", ") || "--"}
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
            <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Handoff
            </p>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Channel</dt>
                <dd className="font-semibold capitalize">
                  {order.fulfillmentType}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Rider</dt>
                <dd className="font-semibold">
                  {order.fulfillmentType === "delivery"
                    ? (order.deliveryAssignment?.partnerUserId ?? "Unassigned")
                    : "Counter pickup"}
                </dd>
              </div>
              {order.deliveryAssignment ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Delivery status</dt>
                  <dd className="font-semibold capitalize">
                    {order.deliveryAssignment.status.replace(/_/g, " ")}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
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
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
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
                    {entry.note ? ` - ${entry.note}` : ""}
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

          <p className="text-xs text-muted-foreground">
            Order summary - {itemSummary}
          </p>

          <Button
            asChild
            className="w-full rounded-2xl border-[#DDD3C5] bg-[#F3EBDD] py-8 text-lg font-semibold hover:bg-[#EDE4D4]"
            variant="secondary"
          >
            <Link href="/kds/ready">Back to Ready Handoff</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
