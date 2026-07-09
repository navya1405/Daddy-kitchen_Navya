"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

import type { KdsPaymentDto } from "@repo/shared";

import { ChannelPill, TimingPill } from "@/components/kds/kds-tags";
import { useKdsOrder } from "@/hooks/kds/use-kds-order";

type Props = {
  orderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function formatOrderRef(ref: string) {
  return ref.startsWith("#") ? ref : `#${ref}`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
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

function humanize(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function paymentModeLabel(payment: KdsPaymentDto): string {
  const gateway = humanize(payment.gateway);
  const type = humanize(payment.type);
  if (gateway === "—" && type === "—") return "Payment";
  if (gateway === "—") return type;
  if (type === "—" || gateway === type) return gateway;
  return `${gateway} · ${type}`;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">
      {children}
    </p>
  );
}

export function KdsOrderDetailSheet({ orderId, open, onOpenChange }: Props) {
  const query = useKdsOrder(orderId ?? undefined, { enabled: open });
  const order = query.data;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto p-0 data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="border-b bg-surface-warm p-5">
          <SheetTitle className="text-xl font-black tracking-tight">
            {order ? formatOrderRef(order.displayReference) : "Order details"}
          </SheetTitle>
          {order ? (
            <>
              <SheetDescription className="sr-only">
                Full details for order {formatOrderRef(order.displayReference)}
              </SheetDescription>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <TimingPill timing={order.timing} />
                <ChannelPill channel={order.fulfillmentType} />
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide">
                  {order.status}
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-muted-foreground">
                Placed {formatDateTime(order.placedAt)}
                {order.timing === "pre-order" && order.scheduledFor
                  ? ` · Scheduled ${formatDateTime(order.scheduledFor)}`
                  : ""}
              </p>
            </>
          ) : (
            <SheetDescription>
              {query.isError
                ? query.error instanceof Error
                  ? query.error.message
                  : "Could not load order."
                : "Loading order…"}
            </SheetDescription>
          )}
        </SheetHeader>

        {order ? (
          <div className="space-y-6 p-5">
            <section className="space-y-2">
              <SectionLabel>Items</SectionLabel>
              <ul className="space-y-2">
                {order.items.map((line) => (
                  <li
                    key={line.id}
                    className="rounded-xl bg-[#F8F3EB] px-3 py-2.5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-semibold">
                        {line.quantity}× {line.name}
                      </p>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide capitalize ring-1 ring-input">
                        {line.status}
                      </span>
                    </div>
                    {line.note ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {line.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>

            {order.customer.note ? (
              <section className="rounded-xl border border-primary/40 bg-orange-50/80 px-4 py-3 text-sm leading-relaxed text-orange-950">
                <SectionLabel>Special instructions</SectionLabel>
                <p className="mt-1.5 font-medium">{order.customer.note}</p>
              </section>
            ) : null}

            <section className="space-y-2 rounded-xl bg-[#F8F3EB] p-4">
              <SectionLabel>Customer &amp; fulfilment</SectionLabel>
              <dl className="grid gap-2 text-sm">
                <Row label="Type" value={humanize(order.fulfillmentType)} />
                <Row label="Customer" value={order.customer.name} />
                {order.customer.phone ? (
                  <Row label="Phone" value={order.customer.phone} />
                ) : null}
                {order.customer.email ? (
                  <Row label="Email" value={order.customer.email} />
                ) : null}
              </dl>
              {order.deliveryAddress &&
              order.fulfillmentType === "delivery" ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  {[
                    order.deliveryAddress.line1,
                    order.deliveryAddress.line2,
                    order.deliveryAddress.city,
                    order.deliveryAddress.postalCode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  {order.deliveryAddress.instructions
                    ? ` — ${order.deliveryAddress.instructions}`
                    : ""}
                </p>
              ) : null}
            </section>

            <section className="space-y-3 rounded-xl bg-[#F8F3EB] p-4">
              <SectionLabel>Payment</SectionLabel>
              <dl className="grid gap-2 text-sm">
                <Row
                  label="Total"
                  value={formatMoney(
                    order.totalMinor,
                    order.currencyCode,
                    "en-GB",
                  )}
                  strong
                />
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Amount collected</dt>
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
                ) : (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Status</dt>
                    <dd className="font-semibold text-emerald-700">
                      Paid in full
                    </dd>
                  </div>
                )}
              </dl>

              <div className="space-y-2 border-t border-[#E4D9C8] pt-3">
                <p className="text-xs font-semibold text-muted-foreground">
                  Mode of payment
                </p>
                {order.payments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No payments recorded yet.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {order.payments.map((payment) => (
                      <li
                        key={payment.id}
                        className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-input"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {paymentModeLabel(payment)}
                          </p>
                          <p className="text-xs capitalize text-muted-foreground">
                            {humanize(payment.status)}
                            {payment.paidAt
                              ? ` · ${formatDateTime(payment.paidAt)}`
                              : ""}
                          </p>
                        </div>
                        <span className="shrink-0 font-bold tabular-nums">
                          {formatMoney(
                            payment.amountMinor,
                            payment.currencyCode,
                            "en-GB",
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {order.deliveryAssignment ? (
              <section className="space-y-2 rounded-xl bg-[#F8F3EB] p-4">
                <SectionLabel>Delivery</SectionLabel>
                <dl className="grid gap-2 text-sm">
                  <Row
                    label="Status"
                    value={humanize(order.deliveryAssignment.status)}
                  />
                  {order.deliveryAssignment.notes ? (
                    <Row
                      label="Notes"
                      value={order.deliveryAssignment.notes}
                    />
                  ) : null}
                </dl>
              </section>
            ) : null}

            <section className="space-y-2 rounded-xl bg-[#F8F3EB] p-4">
              <SectionLabel>Status timeline</SectionLabel>
              <ul className="space-y-2 text-sm">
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
        ) : query.isError ? (
          <div className="p-5 text-sm text-destructive">
            {query.error instanceof Error
              ? query.error.message
              : "Could not load order."}
          </div>
        ) : (
          <div className="space-y-3 p-5">
            <div className="h-24 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-32 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-32 animate-pulse rounded-xl bg-muted/60" />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("text-right", strong ? "font-bold" : "font-semibold")}>
        {value}
      </dd>
    </div>
  );
}
