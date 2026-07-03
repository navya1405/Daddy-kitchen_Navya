import Link from "next/link";
import {
  CalendarClock,
  ChefHat,
  Clock,
  LogIn,
  PackageCheck,
  ReceiptText,
} from "lucide-react";

import type {
  AccountOrderSummaryDto,
  PublicCustomerOrderStatus,
  PublicGuestTrackedOrderSummaryDto,
} from "@repo/shared";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

type OrdersHubPageProps = {
  locale: string;
  accountOrders?: AccountOrderSummaryDto[];
  guestTrackedOrders?: PublicGuestTrackedOrderSummaryDto[];
  viewer: "signed-in" | "signed-out";
};

const STATUS_LABELS: Record<PublicCustomerOrderStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  amended: "Updated",
  preparing: "Preparing",
  ready: "Ready",
  dispatched: "Out for delivery",
  delivered: "Delivered",
  collected: "Collected",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const ACTIVE_STATUSES = new Set<PublicCustomerOrderStatus>([
  "placed",
  "confirmed",
  "amended",
  "preparing",
  "ready",
  "dispatched",
]);

type OrderSummary = AccountOrderSummaryDto | PublicGuestTrackedOrderSummaryDto;

function formatPlacedAt(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatPreOrderSchedule(
  preOrder: NonNullable<OrderSummary["preOrder"]>,
  locale: string,
) {
  const date = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(`${preOrder.fulfillmentDate}T00:00:00`));
  return preOrder.slotTime ? `${date}, ${preOrder.slotTime}` : date;
}

function shortOrderNumber(publicId: string) {
  return publicId.slice(-6).toUpperCase();
}

function OrderSummaryCard({
  order,
  locale,
}: {
  order: OrderSummary;
  locale: string;
}) {
  const isActive = ACTIVE_STATUSES.has(order.status);
  const isPreOrder = Boolean(order.preOrder);
  const showPrepEta =
    order.prepEtaMinutes !== null &&
    ["confirmed", "amended", "preparing"].includes(order.status);
  const trackingHref =
    "trackingUrl" in order ? order.trackingUrl : `/orders/${order.publicId}`;

  return (
    <li
      className={`relative overflow-hidden rounded-3xl border bg-card p-4 shadow-sm sm:p-5 ${
        isPreOrder ? "border-teal-200" : "border-primary-100"
      }`}
    >
      <div
        aria-hidden
        className={`pointer-events-none absolute right-0 top-0 h-24 w-24 rounded-bl-[2rem] bg-gradient-to-bl to-transparent ${
          isPreOrder
            ? "from-teal-500/15 via-teal-500/5"
            : "from-primary/15 via-primary/5"
        }`}
      />
      <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className={`font-mono text-[0.7rem] font-bold uppercase tracking-[0.18em] ${
                isPreOrder ? "text-teal-700" : "text-primary"
              }`}
            >
              #{shortOrderNumber(order.publicId)}
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-primary-950">
              {order.outlet.name}
            </h2>
            {order.preOrder ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-teal-700">
                <CalendarClock className="size-3.5 shrink-0" />
                Pre-order · Scheduled for{" "}
                {formatPreOrderSchedule(order.preOrder, locale)}
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                {order.fulfillmentType === "delivery" ? "Delivery" : "Pickup"} at{" "}
                {order.outlet.city ?? "selected outlet"}
              </p>
            )}
          </div>
          <div className="text-right">
            <p
              className={`text-lg font-extrabold ${
                isPreOrder ? "text-teal-700" : "text-primary"
              }`}
            >
              {formatMoney(order.totalMinor, order.currencyCode, locale)}
            </p>
            <p className="text-xs text-muted-foreground">
              {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide ${
              isActive
                ? isPreOrder
                  ? "border-teal-200 bg-teal-50 text-teal-800"
                  : "border-primary-200 bg-primary-50 text-primary-900"
                : "border-slate-200 bg-slate-50 text-slate-700"
            }`}
          >
            {STATUS_LABELS[order.status]}
          </span>
          <span className="rounded-full border border-border bg-background px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide text-muted-foreground">
            {formatPlacedAt(order.placedAt, locale)}
          </span>
          {order.balanceDueMinor > 0 ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide text-amber-800">
              {isPreOrder ? "Deposit paid · " : "Balance due "}
              {formatMoney(order.balanceDueMinor, order.currencyCode, locale)}
              {isPreOrder ? " due on collection" : ""}
            </span>
          ) : null}
          {showPrepEta ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide text-amber-800">
              <ChefHat className="size-3" />
              Prep ETA {order.prepEtaMinutes} min
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-primary-100 pt-4">
          <Button asChild size="sm" className="rounded-xl text-primary-foreground">
            <Link href={trackingHref}>Track order</Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="rounded-xl">
            <Link href={`/outlets/${order.outlet.code}`}>Order again</Link>
          </Button>
        </div>
      </div>
    </li>
  );
}

function OrdersList({
  orders,
  locale,
}: {
  orders: OrderSummary[];
  locale: string;
}) {
  return (
    <ul className="space-y-3">
      {orders.map((order) => (
        <OrderSummaryCard key={order.publicId} order={order} locale={locale} />
      ))}
    </ul>
  );
}

export function OrdersHubPage({
  locale,
  accountOrders = [],
  guestTrackedOrders = [],
  viewer,
}: OrdersHubPageProps) {
  const signedIn = viewer === "signed-in";
  const visibleOrders = signedIn ? accountOrders : guestTrackedOrders;
  const preOrders = visibleOrders.filter((order) => order.preOrder);
  const regularOrders = visibleOrders.filter((order) => !order.preOrder);
  const isEmpty = visibleOrders.length === 0;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-primary-300/35 bg-gradient-to-br from-primary via-primary-500 to-primary-600 p-5 text-primary-foreground shadow-[0_14px_34px_-16px_rgba(0,0,0,0.35)] ring-1 ring-primary-950/10 sm:p-6 md:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_42%),radial-gradient(circle_at_bottom_left,rgba(124,45,18,0.26),transparent_48%)]"
        />
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/12 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-primary-foreground">
            <ReceiptText className="size-3.5" />
            {signedIn ? "Account history" : "Order tracking"}
          </div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Your orders
          </h1>
          <p className="text-sm leading-6 text-primary-foreground/90 sm:text-base">
            {signedIn
              ? "Only orders placed while signed in appear in this account history."
              : "Sign in for permanent order history, or use the original guest tracking link for guest orders."}
          </p>
          {!signedIn ? (
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                asChild
                variant="outline"
                className="rounded-xl border-white bg-white text-primary-950 hover:bg-white/90 hover:text-primary-950"
              >
                <Link href="/login">
                  <LogIn className="mr-1.5 size-4" />
                  Sign in
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-xl border-white/45 bg-white/10 text-primary-foreground hover:bg-white/15"
              >
                <Link href="/signup">Create account</Link>
              </Button>
            </div>
          ) : null}
        </div>
      </section>

      {preOrders.length > 0 ? (
        <section className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">
                Upcoming pre-orders
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-primary-950">
                Scheduled for a future date
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
              <CalendarClock className="size-3.5" />
              {preOrders.length} pre-order{preOrders.length === 1 ? "" : "s"}
            </div>
          </div>
          <OrdersList orders={preOrders} locale={locale} />
        </section>
      ) : null}

      <section className="mt-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              {signedIn ? "Signed-in orders" : "Guest-tracked orders"}
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-primary-950">
              {signedIn
                ? "Account order history"
                : "Recent orders on this browser"}
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-900">
            <PackageCheck className="size-3.5" />
            {regularOrders.length} order{regularOrders.length === 1 ? "" : "s"}
          </div>
        </div>

        {regularOrders.length > 0 ? (
          <OrdersList orders={regularOrders} locale={locale} />
        ) : !isEmpty ? (
          <div className="rounded-3xl border border-primary-100 bg-card p-6 text-center text-sm text-muted-foreground shadow-sm">
            No standard orders — all your activity is in upcoming pre-orders
            above.
          </div>
        ) : signedIn ? (
          <div className="rounded-3xl border border-primary-100 bg-card p-6 text-center shadow-sm">
            <Clock className="mx-auto size-8 text-primary" />
            <h3 className="mt-3 text-lg font-extrabold text-primary-950">
              No signed-in orders yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              Orders placed as a guest stay guest-only. Place your next order
              while signed in to see it here.
            </p>
            <Button asChild className="mt-4 rounded-xl text-primary-foreground">
              <Link href="/">Browse outlets</Link>
            </Button>
          </div>
        ) : (
          <div className="rounded-3xl border border-primary-100 bg-card p-6 text-center shadow-sm">
            <Clock className="mx-auto size-8 text-primary" />
            <h3 className="mt-3 text-lg font-extrabold text-primary-950">
              No guest-tracked orders found
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              Guest orders are tracked from the original order link and the
              browser cookie set during checkout. Sign in before checkout for
              account history.
            </p>
          </div>
        )}
      </section>

      {!signedIn && guestTrackedOrders.length > 0 ? (
        <p className="mt-4 rounded-2xl border border-primary-100 bg-primary-50/60 px-4 py-3 text-sm text-muted-foreground">
          These guest orders are shown only because this browser still has valid
          tracking cookies. They are not merged into account history.
        </p>
      ) : null}
    </div>
  );
}
