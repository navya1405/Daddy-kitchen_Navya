"use client";

import { useState } from "react";

import type { AdminOrderStatus, Market } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { OrderAssignDeliveryDialog } from "@/components/admin/orders/order-assign-delivery-dialog";
import { OrderCancelDialog } from "@/components/admin/orders/order-cancel-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrderDetail } from "@/hooks/admin/orders/use-orders";
import { formatMoney } from "@/lib/money";

type OrderDetailSheetProps = {
  market: Market;
  orderId: string | null;
  onOpenChange: (open: boolean) => void;
};

const TERMINAL_STATUSES: AdminOrderStatus[] = [
  "delivered",
  "collected",
  "completed",
  "cancelled",
  "refunded",
];

const STATUS_LABELS: Record<AdminOrderStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  amended: "Amended",
  preparing: "Preparing",
  ready: "Ready",
  dispatched: "Dispatched",
  delivered: "Delivered",
  collected: "Collected",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export function OrderDetailSheet({
  market,
  orderId,
  onOpenChange,
}: OrderDetailSheetProps) {
  const currency = marketDefaults[market].currency;
  const locale = marketDefaults[market].locale;
  const detailQuery = useAdminOrderDetail(market, orderId);
  const order = detailQuery.data;

  const [cancelOpen, setCancelOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  const money = (minor: number) => formatMoney(minor, currency, locale);
  const canCancel = order ? !TERMINAL_STATUSES.includes(order.status) : false;
  const canAssign = order ? order.fulfillmentType === "delivery" : false;

  return (
    <Sheet open={Boolean(orderId)} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto sm:max-w-xl"
      >
        <SheetHeader>
          <SheetTitle>
            {order ? `Order ${order.displayReference}` : "Order detail"}
          </SheetTitle>
          <SheetDescription>
            {order
              ? `${order.timing === "pre-order" ? "Pre-order" : "Instant"} · ${
                  order.fulfillmentType
                }`
              : "Loading order details…"}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 px-4 pb-8">
          {detailQuery.isPending ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : detailQuery.isError || !order ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              Couldn&apos;t load this order. Please try again.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    TERMINAL_STATUSES.includes(order.status)
                      ? "secondary"
                      : "default"
                  }
                >
                  {STATUS_LABELS[order.status]}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Placed {new Date(order.placedAt).toLocaleString(locale)}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {canAssign ? (
                  <Button size="sm" onClick={() => setAssignOpen(true)}>
                    {order.deliveryAssignment
                      ? "Reassign delivery"
                      : "Assign delivery"}
                  </Button>
                ) : null}
                {canCancel ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setCancelOpen(true)}
                  >
                    Cancel order
                  </Button>
                ) : null}
              </div>

              {/* CUSTOMER */}
              <Section title="Customer">
                <Row label="Name" value={order.customer.name} />
                <Row label="Phone" value={order.customer.phone ?? "—"} />
                <Row label="Email" value={order.customer.email ?? "—"} />
                {order.customer.note ? (
                  <Row label="Note" value={order.customer.note} />
                ) : null}
              </Section>

              {/* DELIVERY ADDRESS */}
              {order.deliveryAddress ? (
                <Section title="Delivery address">
                  <Row
                    label="Recipient"
                    value={order.deliveryAddress.recipient ?? "—"}
                  />
                  <Row
                    label="Phone"
                    value={order.deliveryAddress.phone ?? "—"}
                  />
                  <Row
                    label="Address"
                    value={[
                      order.deliveryAddress.line1,
                      order.deliveryAddress.line2,
                      order.deliveryAddress.city,
                      order.deliveryAddress.postalCode,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  />
                  {order.deliveryAddress.instructions ? (
                    <Row
                      label="Instructions"
                      value={order.deliveryAddress.instructions}
                    />
                  ) : null}
                  {order.deliveryAssignment ? (
                    <Row
                      label="Assignment"
                      value={order.deliveryAssignment.status}
                    />
                  ) : null}
                </Section>
              ) : null}

              {/* ITEMS */}
              <Section title={`Items (${order.items.length})`}>
                <ul className="space-y-2">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-foreground">
                          {item.quantity}× {item.itemName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {item.brandName}
                          {item.kitchenName ? ` · ${item.kitchenName}` : ""}
                        </p>
                        {item.note ? (
                          <p className="text-xs text-muted-foreground">
                            Note: {item.note}
                          </p>
                        ) : null}
                      </div>
                      <span className="shrink-0 tabular-nums">
                        {money(item.lineTotalMinor)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Section>

              {/* TOTALS */}
              <Section title="Payment breakdown">
                <Row label="Subtotal" value={money(order.totals.subtotalMinor)} />
                {order.totals.deliveryFeeMinor > 0 ? (
                  <Row
                    label="Delivery fee"
                    value={money(order.totals.deliveryFeeMinor)}
                  />
                ) : null}
                {order.totals.taxMinor > 0 ? (
                  <Row label="Tax" value={money(order.totals.taxMinor)} />
                ) : null}
                {order.totals.feeMinor > 0 ? (
                  <Row label="Fees" value={money(order.totals.feeMinor)} />
                ) : null}
                {order.totals.discountMinor > 0 ? (
                  <Row
                    label="Discount"
                    value={`-${money(order.totals.discountMinor)}`}
                  />
                ) : null}
                {order.totals.giftCardMinor > 0 ? (
                  <Row
                    label="Gift card"
                    value={`-${money(order.totals.giftCardMinor)}`}
                  />
                ) : null}
                <Separator className="my-2" />
                <Row
                  label="Total"
                  value={money(order.totals.totalMinor)}
                  emphasize
                />
                <Row label="Paid" value={money(order.totals.paidMinor)} />
                <Row
                  label="Balance due"
                  value={money(order.totals.balanceDueMinor)}
                  emphasize={order.totals.balanceDueMinor > 0}
                />
              </Section>

              {order.refunds.lines.length > 0 || order.refunds.totalRefundableMinor > 0 ? (
                <Section title="Refunds">
                  <Row label="Refundable" value={money(order.refunds.totalRefundableMinor)} />
                  <Row label="Pending" value={money(order.refunds.totalPendingMinor)} />
                  <Row label="Refunded" value={money(order.refunds.totalRefundedMinor)} />
                  {order.refunds.totalFailedMinor > 0 ? (
                    <Row label="Failed" value={money(order.refunds.totalFailedMinor)} emphasize />
                  ) : null}
                  {order.refunds.lines.length > 0 ? (
                    <ul className="mt-3 divide-y divide-border rounded-md border border-border">
                      {order.refunds.lines.map((refund) => (
                        <li key={refund.id} className="space-y-1 p-2 text-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="capitalize text-foreground">
                              {refund.method.replace("_", " ")} · {refund.status}
                            </span>
                            <span className="tabular-nums">
                              {money(refund.amountMinor)}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Created {new Date(refund.createdAt).toLocaleString(locale)}
                            {refund.processedAt
                              ? ` · Processed ${new Date(refund.processedAt).toLocaleString(locale)}`
                              : ""}
                          </p>
                          {refund.failureMessage ? (
                            <p className="text-xs text-destructive">
                              {refund.failureMessage}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </Section>
              ) : null}

              {/* TIMELINE */}
              <Section title="Timeline">
                <ol className="space-y-2">
                  {order.timeline.map((event) => (
                    <li key={event.id} className="text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">
                          {STATUS_LABELS[event.status] ?? event.status}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(event.createdAt).toLocaleString(locale)}
                        </span>
                      </div>
                      {event.note ? (
                        <p className="text-xs text-muted-foreground">
                          {event.note}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </Section>

              {/* AMENDMENTS */}
              {order.amendments.length > 0 ? (
                <Section title="Amendment history">
                  <ul className="space-y-2">
                    {order.amendments.map((amendment) => (
                      <li key={amendment.id} className="text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-foreground">
                            {money(amendment.previousTotalMinor)} →{" "}
                            {money(amendment.newTotalMinor)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(amendment.createdAt).toLocaleString(
                              locale,
                            )}
                          </span>
                        </div>
                        {amendment.reason ? (
                          <p className="text-xs text-muted-foreground">
                            {amendment.reason}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </Section>
              ) : null}
            </>
          )}
        </div>
      </SheetContent>

      <OrderCancelDialog
        market={market}
        order={order ?? null}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
      />
      <OrderAssignDeliveryDialog
        market={market}
        order={order ?? null}
        open={assignOpen}
        onOpenChange={setAssignOpen}
      />
    </Sheet>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      <div className="rounded-lg border border-border bg-card p-3">
        {children}
      </div>
    </section>
  );
}

function Row({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-0.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={
          emphasize
            ? "text-right font-semibold text-foreground"
            : "text-right text-foreground"
        }
      >
        {value}
      </span>
    </div>
  );
}
