"use client";

import Link from "next/link";
import { ArrowLeftIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

import { ChannelPill, TimingPill } from "@/components/kds/kds-tags";
import { KdsOrderDetailSkeleton } from "@/components/kds/kds-order-detail-skeleton";
import {
  formatDuration,
  useLiveSeconds,
} from "@/components/kds/kds-live-clock";

import { useKdsOrder } from "@/hooks/kds/use-kds-order";
import {
  useUpdateKdsOrderItemStatus,
  useUpdateKdsOrderStatus,
} from "@/hooks/kds/use-kds-order-actions";

type Props = {
  slug: string;
};

function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

function formatClock(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function elapsedSeconds(confirmedAt: string | null, placedAt: string): number {
  const startIso = confirmedAt ?? placedAt;
  const ts = new Date(startIso).getTime();
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((Date.now() - ts) / 1000));
}

export function KdsOrderDetailScreen({ slug }: Props) {
  const query = useKdsOrder(slug);
  const updateStatus = useUpdateKdsOrderStatus();
  const updateItem = useUpdateKdsOrderItemStatus();

  const order = query.data;
  const initial = order ? elapsedSeconds(order.confirmedAt, order.placedAt) : 0;
  const live = useLiveSeconds(initial);

  if (query.isLoading || !order) {
    return (
      <div className="bg-zinc-800">
        {query.isError ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-white">
            <p className="text-center text-sm text-zinc-200">
              {query.error instanceof Error
                ? query.error.message
                : "Order not found."}
            </p>
            <Button asChild variant="secondary">
              <Link href="/kds/active">Back to Active</Link>
            </Button>
          </div>
        ) : (
          <KdsOrderDetailSkeleton />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-6rem)] bg-zinc-800 px-4 py-6 text-foreground md:px-10">
      <div className="relative mx-auto max-w-5xl rounded-3xl border-2 border-primary bg-white p-6 shadow-xl md:p-10">
        <Button
          asChild
          className="absolute top-4 right-4 rounded-lg border-[#E8DCC9] bg-[#F5EFE3]"
          size="icon"
          variant="outline"
        >
          <Link href="/kds/active" aria-label="Close detail">
            <XIcon className="size-4" />
          </Link>
        </Button>

        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
          <div>
            <p className="text-2xl font-bold">
              {formatOrderRef(order.displayReference)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <TimingPill timing={order.timing} />
              <ChannelPill channel={order.fulfillmentType} />
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide">
                {order.status}
              </span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold tabular-nums text-primary">
              {formatDuration(live)}
            </p>
            <p className="text-xs font-medium text-muted-foreground">elapsed</p>
          </div>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <section>
              <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Items
              </p>
              <div className="mt-2 space-y-3">
                {order.items.map((line) => (
                  <div
                    key={line.id}
                    className="rounded-xl bg-[#F8F3EB] px-4 py-3"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-bold">
                        {line.quantity}× {line.name}
                      </p>
                      <button
                        type="button"
                        className="rounded-full bg-white px-3 py-1 text-xs font-bold capitalize ring-1 ring-input hover:bg-muted/50"
                        disabled={updateItem.isPending}
                        onClick={() =>
                          updateItem.mutate({
                            orderId: order.id,
                            itemId: line.id,
                            body: {
                              status:
                                line.status === "ready" ? "preparing" : "ready",
                            },
                          })
                        }
                      >
                        {line.status}
                      </button>
                    </div>
                    {line.note ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {line.note}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>

            {order.customer.note ? (
              <section className="rounded-xl border border-primary/40 bg-orange-50/80 px-4 py-4 text-sm leading-relaxed text-orange-950">
                <p className="text-[0.6875rem] font-bold tracking-[0.2em] uppercase text-orange-950/70">
                  Special instructions
                </p>
                <p className="mt-2 font-medium">{order.customer.note}</p>
              </section>
            ) : null}
          </div>

          <div className="space-y-4">
            <section className="rounded-xl bg-[#F8F3EB] p-4">
              <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Fulfillment
              </p>
              <dl className="mt-3 grid gap-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Type</dt>
                  <dd className="font-semibold capitalize">
                    {order.fulfillmentType}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Customer</dt>
                  <dd className="font-semibold">{order.customer.name}</dd>
                </div>
                {order.customer.phone ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Phone</dt>
                    <dd className="font-semibold">{order.customer.phone}</dd>
                  </div>
                ) : null}
              </dl>
            </section>

            <section className="rounded-xl bg-[#F8F3EB] p-4">
              <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Payment
              </p>
              <dl className="mt-3 grid gap-2 text-sm">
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

            <section className="rounded-xl bg-[#F8F3EB] p-4">
              <p className="text-[0.6875rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Status timeline
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {order.statusLogs.map((entry) => (
                  <li key={entry.id} className="flex gap-3">
                    <span className="font-bold tabular-nums">
                      {formatClock(entry.createdAt)}
                    </span>
                    <span className="capitalize text-muted-foreground">
                      {entry.status.replace(/_/g, " ")}
                      {entry.note ? ` — ${entry.note}` : ""}
                    </span>
                  </li>
                ))}
                {order.statusLogs.length === 0 ? (
                  <li className="text-muted-foreground">
                    No updates recorded yet.
                  </li>
                ) : null}
              </ul>
            </section>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-end gap-3">
          <Button asChild variant="outline" className="rounded-xl">
            <Link href="/kds/active">
              <ArrowLeftIcon className="mr-2 size-4" />
              Back to board
            </Link>
          </Button>
          <Button
            type="button"
            className="rounded-xl px-10 py-7 text-lg font-bold"
            disabled={updateStatus.isPending || order.status === "ready"}
            onClick={() =>
              updateStatus.mutate({
                orderId: order.id,
                body: { status: "ready", station: "kitchen" },
              })
            }
          >
            {updateStatus.isPending ? "Updating…" : "Mark Ready ✓"}
          </Button>
        </div>
      </div>
    </div>
  );
}
