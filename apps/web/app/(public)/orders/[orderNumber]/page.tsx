import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  ChefHat,
  ChevronDown,
  Clock,
  MapPin,
  PartyPopper,
  Truck,
  UtensilsCrossed,
  Wallet,
  RefreshCcw,
  XCircle,
} from "lucide-react";

import { OrderFeedbackSection } from "@/components/public/order-feedback-section";
import { OrderStatusRefresh } from "@/components/public/order-status-refresh";
import { PaymentPendingBadge } from "@/components/public/payment-pending-badge";
import { PreorderCancelButton } from "@/components/public/preorder-cancel-button";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { fetchOrderDetails } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type OrderConfirmationPageProps = {
  params: Promise<{
    orderNumber: string;
  }>;
};

type StatusStep = "placed" | "preparing" | "ready" | "dispatched" | "completed";

const PICKUP_STATUS_STEPS: readonly StatusStep[] = [
  "placed",
  "preparing",
  "ready",
  "completed",
] as const;
const DELIVERY_STATUS_STEPS: readonly StatusStep[] = [
  "placed",
  "preparing",
  "ready",
  "dispatched",
  "completed",
] as const;

const STATUS_STEP_BY_STATUS = {
  placed: "placed",
  confirmed: "placed",
  amended: "placed",
  preparing: "preparing",
  ready: "ready",
  dispatched: "dispatched",
  delivered: "completed",
  collected: "completed",
  completed: "completed",
  cancelled: "completed",
  refunded: "completed",
} as const;

const STATUS_CONFIG = {
  placed: {
    label: "Order Placed",
    color: "text-primary-700",
    bg: "bg-primary-100",
  },
  confirmed: {
    label: "Confirmed",
    color: "text-primary-700",
    bg: "bg-primary-100",
  },
  amended: {
    label: "Updated",
    color: "text-primary-700",
    bg: "bg-primary-100",
  },
  preparing: {
    label: "Preparing",
    color: "text-amber-700",
    bg: "bg-amber-100",
  },
  ready: { label: "Ready", color: "text-green-700", bg: "bg-green-100" },
  dispatched: {
    label: "Out for delivery",
    color: "text-green-700",
    bg: "bg-green-100",
  },
  delivered: {
    label: "Delivered",
    color: "text-slate-700",
    bg: "bg-slate-100",
  },
  collected: {
    label: "Collected",
    color: "text-slate-700",
    bg: "bg-slate-100",
  },
  completed: {
    label: "Completed",
    color: "text-slate-700",
    bg: "bg-slate-100",
  },
  cancelled: { label: "Cancelled", color: "text-red-700", bg: "bg-red-100" },
  refunded: { label: "Refunded", color: "text-slate-700", bg: "bg-slate-100" },
};

const STEP_ICONS = {
  placed: Clock,
  preparing: ChefHat,
  ready: UtensilsCrossed,
  dispatched: Truck,
  completed: Check,
};

const TERMINAL_STATUSES = new Set([
  "delivered",
  "collected",
  "completed",
  "cancelled",
  "refunded",
]);

const PREP_ETA_STATUSES = new Set(["confirmed", "amended", "preparing"]);

const REFUND_STATUS_LABELS = {
  pending: "Queued",
  initiated: "Initiated",
  completed: "Refunded",
  failed: "Needs support",
} as const;

const REFUND_STATUS_CLASSES = {
  pending: "bg-amber-100 text-amber-800",
  initiated: "bg-primary-100 text-primary-800",
  completed: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
} as const;

const REFUND_METHOD_LABELS = {
  card: "Card",
  gift_card: "Gift card",
  manual: "Manual",
  unknown: "Payment method",
} as const;

function shortOrderNumber(publicId: string) {
  return publicId.slice(-6).toUpperCase();
}

export default async function OrderConfirmationPage({
  params,
}: OrderConfirmationPageProps) {
  const { orderNumber } = await params;
  const runtime = await getRequestRuntimeConfig();
  const headerStore = await headers();
  const orderDetails = await fetchOrderDetails(
    runtime,
    orderNumber,
    headerStore.get("cookie"),
  );

  if (!orderDetails) {
    notFound();
  }

  const { order, outlet, items } = orderDetails;
  const locale = runtime.market.locale;
  const statusConfig = STATUS_CONFIG[order.status];
  const statusSteps =
    order.fulfillmentType === "delivery"
      ? DELIVERY_STATUS_STEPS
      : PICKUP_STATUS_STEPS;
  const currentStep = STATUS_STEP_BY_STATUS[order.status];
  const currentStepIndex = statusSteps.includes(currentStep)
    ? statusSteps.indexOf(currentStep)
    : statusSteps.length - 1;
  const pageUpdatedAt = new Date().toISOString();
  const fmt = (minor: number) => formatMoney(minor, order.currency, locale);
  const discountAdjustments = orderDetails.adjustments.filter(
    (line) => line.kind === "discount",
  );
  const feeAdjustments = orderDetails.adjustments.filter(
    (line) => line.kind === "fee",
  );
  const taxAdjustments = orderDetails.adjustments.filter(
    (line) => line.kind === "tax",
  );
  const donationAdjustments = orderDetails.adjustments.filter(
    (line) => line.kind === "donation",
  );
  const shortId = shortOrderNumber(order.orderNumber);
  const isCancelled = order.status === "cancelled";
  const isOnlinePayment = order.paymentMethod === "online";
  const hasGiftCard = order.giftCardMinor > 0;
  const giftCardCoversAll =
    hasGiftCard && order.giftCardMinor >= order.totalMinor;
  // The instrument string is whatever the gateway reported (e.g. "card",
  // "upi") — surfaced verbatim, only capitalised for display.
  const instrumentLabel = order.paymentInstrument
    ? order.paymentInstrument.charAt(0).toUpperCase() +
      order.paymentInstrument.slice(1)
    : null;
  const isPaymentPending =
    !isCancelled &&
    isOnlinePayment &&
    (order.paymentStatus === "pending" || order.balanceDueMinor > 0);
  const showBalanceDue = !isCancelled && order.balanceDueMinor > 0;
  const onlineMethodLabel = instrumentLabel ?? "Online payment";
  const baseLabel = giftCardCoversAll
    ? "Gift card"
    : isOnlinePayment
      ? isPaymentPending
        ? onlineMethodLabel
        : (instrumentLabel ?? "Paid online")
      : order.paymentMethod === "pay_at_pickup"
        ? "Pay at pickup"
        : "Cash on delivery";
  const paymentLabel =
    hasGiftCard && !giftCardCoversAll ? `${baseLabel} + gift card` : baseLabel;
  const paymentSubLabel =
    isCancelled
      ? "Order cancelled"
      : order.balanceDueMinor <= 0
      ? giftCardCoversAll
        ? "Paid with gift card"
        : "Paid"
      : isOnlinePayment
        ? "Payment pending"
        : "Due at handoff";
  const balanceDueLabel = isPaymentPending
    ? "balance due"
    : order.paymentMethod === "pay_at_pickup"
      ? "due at pickup"
      : order.fulfillmentType === "delivery"
        ? "due on delivery"
        : "due at handoff";
  const placedDate = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(order.createdAt));
  const showDeliveryEta =
    order.fulfillmentType === "delivery" && !TERMINAL_STATUSES.has(order.status);
  const showPrepEta =
    order.prepEtaMinutes !== null && PREP_ETA_STATUSES.has(order.status);
  const prepEta = order.prepEtaMinutes ? `${order.prepEtaMinutes} min` : null;
  const deliveryEta = order.deliveryEtaMinutes
    ? `${order.deliveryEtaMinutes} min`
    : null;
  const preOrder = order.preOrder;
  const canCancelPreOrder =
    preOrder !== null && ["placed", "confirmed"].includes(order.status);
  const cancellationReason = order.cancellationReason;
  const refundSummary = orderDetails.refunds;
  const showRefunds = refundSummary.lines.length > 0;
  const preOrderSchedule = preOrder
    ? (() => {
        const date = new Intl.DateTimeFormat(locale, {
          weekday: "long",
          day: "numeric",
          month: "long",
        }).format(new Date(`${preOrder.fulfillmentDate}T00:00:00`));
        return preOrder.slotTime ? `${date}, ${preOrder.slotTime}` : date;
      })()
    : null;
  const showPreOrderSchedule = preOrderSchedule && !isCancelled;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-2 sm:px-6 sm:pt-4">
      {/* ── Back nav ── */}
      <Button
        variant="ghost"
        size="sm"
        asChild
        className="-ml-2 mb-2 rounded-full text-muted-foreground"
      >
        <Link href="/orders">
          <ArrowLeft className="mr-1 size-4" />
          Back to orders
        </Link>
      </Button>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden rounded-3xl border border-primary-100 bg-gradient-to-br from-primary-50 via-card to-card p-5 shadow-xs">
        <div className="absolute -right-12 -top-12 size-40 rounded-full bg-primary-100/60 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {preOrder ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100/80 px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-teal-800">
                <CalendarClock className="size-3.5" />
                Pre-order
              </span>
            ) : null}
            {order.status === "placed" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-100/80 px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-primary">
                <PartyPopper className="size-3.5" />
                Order Confirmed
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] ${statusConfig.bg} ${statusConfig.color}`}
              >
                {statusConfig.label}
              </span>
            )}
            <span className="rounded-full border border-primary-100 bg-white/70 px-2.5 py-1 font-mono text-[0.6875rem] font-semibold text-foreground backdrop-blur-sm">
              #{shortId}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
            Thanks, {order.guestName.split(" ")[0]}!
          </h1>

          <div className="mt-3 flex items-start gap-2.5 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="truncate font-semibold leading-tight">
                {outlet.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {outlet.city} · Placed {placedDate}
              </p>
              {showPreOrderSchedule ? (
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                  <CalendarClock className="size-3.5 shrink-0" />
                  Scheduled for {preOrderSchedule}
                </p>
              ) : null}
              {showPrepEta && prepEta ? (
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                  <ChefHat className="size-3.5 shrink-0" />
                  Prep ETA {prepEta}
                </p>
              ) : null}
              {showDeliveryEta && deliveryEta ? (
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-green-700">
                  <Truck className="size-3.5 shrink-0" />
                  Delivery ETA {deliveryEta}
                </p>
              ) : null}
            </div>
          </div>
          </div>

          {showBalanceDue ? (
            <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end sm:text-right">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold tabular-nums text-yellow-600 sm:text-4xl">
                  {fmt(order.balanceDueMinor)}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wide text-yellow-700">
                  {balanceDueLabel}
                </span>
              </div>
              {isPaymentPending ? (
                <PaymentPendingBadge
                  provider={order.paymentProvider}
                  className="mt-1"
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {/* ── Live status ── */}
      <section className="mt-3 rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
        <OrderStatusRefresh initialUpdatedAt={pageUpdatedAt} locale={locale} />

        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Live status
          </p>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.6875rem] font-medium ${statusConfig.bg} ${statusConfig.color}`}
          >
            {statusConfig.label}
          </span>
        </div>

        {showPreOrderSchedule ? (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5">
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-teal-700" />
            <p className="text-xs leading-5 text-teal-800">
              This is a pre-order scheduled for{" "}
              <span className="font-semibold">{preOrderSchedule}</span>.
              Preparation begins closer to your fulfilment date.
            </p>
          </div>
        ) : null}

        {canCancelPreOrder ? (
          <div className="mt-3 flex justify-end">
            <PreorderCancelButton
              publicId={order.orderNumber}
              currency={order.currency}
              locale={locale}
              preOrder={preOrder}
            />
          </div>
        ) : null}

        {showPrepEta && prepEta ? (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
            <ChefHat className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <p className="text-xs leading-5 text-amber-800">
              <span className="font-semibold">Prep ETA:</span> the kitchen
              expects your order to be ready in about {prepEta}. Delivery timing,
              if applicable, is shown separately.
            </p>
          </div>
        ) : null}

        {order.status === "cancelled" && cancellationReason ? (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/80 px-3.5 py-3">
            <XCircle className="mt-0.5 size-4 shrink-0 text-red-700" />
            <div className="min-w-0 text-xs leading-5 text-red-900">
              <p className="font-semibold">Cancellation reason</p>
              <p className="mt-0.5 break-words">{cancellationReason}</p>
            </div>
          </div>
        ) : null}

        <ol className="mt-5 flex items-start">
          {statusSteps.map((step, index) => {
            const isActive = index <= currentStepIndex;
            const isCurrent = index === currentStepIndex;
            const isLast = index === statusSteps.length - 1;
            const isCancelledFinalStep = order.status === "cancelled" && isLast;
            const Icon = isCancelledFinalStep ? XCircle : STEP_ICONS[step];
            const stepLabel = isCancelledFinalStep
              ? STATUS_CONFIG.cancelled.label
              : STATUS_CONFIG[step].label;

            return (
              <li key={step} className="flex flex-1 flex-col items-center">
                <div className="relative flex w-full items-center justify-center">
                  {index > 0 ? (
                    <span
                      className={`absolute left-0 right-1/2 top-1/2 h-[2px] -translate-y-1/2 ${
                        isActive ? "bg-primary" : "bg-primary-100"
                      }`}
                    />
                  ) : null}
                  {!isLast ? (
                    <span
                      className={`absolute left-1/2 right-0 top-1/2 h-[2px] -translate-y-1/2 ${
                        index < currentStepIndex
                          ? "bg-primary"
                          : "bg-primary-100"
                      }`}
                    />
                  ) : null}
                  <span
                    className={`relative z-10 flex size-9 items-center justify-center rounded-full transition-colors sm:size-10 ${
                      isCancelledFinalStep && isCurrent
                        ? "bg-red-600 text-white shadow-[0_0_0_6px] shadow-red-600/15"
                        : isCurrent
                        ? "bg-primary text-white shadow-[0_0_0_6px] shadow-primary/15"
                        : isActive
                          ? "bg-primary-100 text-primary"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Icon className="size-4" />
                  </span>
                </div>
                <span
                  className={`mt-2 text-center text-[0.6875rem] font-medium leading-tight sm:text-xs ${
                    isActive ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {stepLabel}
                </span>
              </li>
            );
          })}
        </ol>

        <details className="group mt-5 border-t border-primary-100 pt-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
            <span>Show order details</span>
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            <div className="flex justify-between gap-3 sm:flex-col sm:gap-0.5">
              <dt className="text-muted-foreground">Reference</dt>
              <dd className="break-all text-right font-mono text-foreground sm:text-left">
                {order.orderNumber}
              </dd>
            </div>
            <div className="flex justify-between gap-3 sm:flex-col sm:gap-0.5">
              <dt className="text-muted-foreground">Placed</dt>
              <dd className="text-right text-foreground sm:text-left">
                {placedDate}
              </dd>
            </div>
            {showDeliveryEta && deliveryEta ? (
              <div className="flex justify-between gap-3 sm:flex-col sm:gap-0.5">
                <dt className="text-muted-foreground">Delivery ETA</dt>
                <dd className="text-right text-foreground sm:text-left">
                  {deliveryEta}
                </dd>
              </div>
            ) : null}
          </dl>
        </details>
      </section>

      {/* ── Items ── */}
      <section className="mt-3 rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Your order
          </p>
          <span className="text-xs text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "items"}
          </span>
        </div>

        <ul className="mt-3 divide-y divide-primary-100/70">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold leading-tight">
                  {item.menuItemName}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.kitchen.name} · Qty {item.quantity}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums">
                {fmt(item.lineTotalMinor)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {showRefunds ? (
        <section className="mt-3 rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                Refunds
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Card refunds usually take 5-10 business days after initiation.
              </p>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary">
              <RefreshCcw className="size-4" />
            </span>
          </div>

          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-2xl bg-primary-50/60 p-3">
              <dt className="text-xs text-muted-foreground">Refunded</dt>
              <dd className="mt-1 font-bold tabular-nums text-foreground">
                {fmt(refundSummary.totalRefundedMinor)}
              </dd>
            </div>
            <div className="rounded-2xl bg-primary-50/60 p-3">
              <dt className="text-xs text-muted-foreground">Pending</dt>
              <dd className="mt-1 font-bold tabular-nums text-foreground">
                {fmt(refundSummary.totalPendingMinor)}
              </dd>
            </div>
            <div className="rounded-2xl bg-primary-50/60 p-3">
              <dt className="text-xs text-muted-foreground">Failed</dt>
              <dd className="mt-1 font-bold tabular-nums text-foreground">
                {fmt(refundSummary.totalFailedMinor)}
              </dd>
            </div>
          </dl>

          <ul className="mt-4 divide-y divide-primary-100/70">
            {refundSummary.lines.map((refund) => (
              <li
                key={refund.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {REFUND_METHOD_LABELS[refund.method]} refund
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Requested {new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                    }).format(new Date(refund.createdAt))}
                    {refund.processedAt
                      ? ` · Processed ${new Intl.DateTimeFormat(locale, {
                          dateStyle: "medium",
                        }).format(new Date(refund.processedAt))}`
                      : ""}
                  </p>
                  {refund.failureMessage ? (
                    <p className="mt-1 text-xs text-red-700">
                      {refund.failureMessage}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide ${REFUND_STATUS_CLASSES[refund.status]}`}
                  >
                    {REFUND_STATUS_LABELS[refund.status]}
                  </span>
                  <span className="text-sm font-bold tabular-nums">
                    {fmt(refund.amountMinor)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* ── Rate your order ── */}
      <OrderFeedbackSection
        market={runtime.market.market}
        orderId={order.id}
        items={items.map((item) => ({
          id: item.id,
          menuItemName: item.menuItemName,
          brandId: item.brandId,
          brandName: item.brandName,
        }))}
      />

      {/* ── Payment + Bill side by side ── */}
      <section className="mt-3 grid gap-3 sm:grid-cols-2 sm:items-start lg:gap-4">
        <div
          className={cn(
            "rounded-3xl border bg-card p-5 shadow-xs sm:p-6",
            isPaymentPending
              ? "border-amber-300 bg-gradient-to-br from-amber-50/90 via-card to-card ring-1 ring-amber-200/80"
              : "border-primary-100",
          )}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Payment
          </p>
          {isPaymentPending ? (
            <div className="mt-3 flex flex-col gap-3 sm:mt-4">
              <PaymentPendingBadge provider={order.paymentProvider} />
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-extrabold tabular-nums text-foreground sm:text-3xl">
                  {fmt(order.balanceDueMinor)}
                </p>
                <span className="text-sm font-semibold text-amber-900/80 sm:text-base">
                  balance due
                </span>
              </div>
              <p className="text-sm text-muted-foreground sm:text-base">
                {paymentLabel}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                You&rsquo;ve paid &mdash; we&rsquo;re just waiting for
                confirmation from{" "}
                {order.paymentProvider === "razorpay" ? "Razorpay" : "Stripe"}.
                This usually clears within 5&ndash;10 minutes, and your kitchen
                starts preparing as soon as it&rsquo;s confirmed.
              </p>
            </div>
          ) : (
            <div className="mt-3 flex items-start gap-3 sm:mt-4 sm:gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary sm:size-11">
                <Wallet className="size-4 sm:size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold leading-snug text-foreground sm:text-lg md:text-xl">
                  {paymentLabel}
                </p>
                <p
                  className={cn(
                    "mt-1 text-xs sm:text-sm",
                    paymentSubLabel === "Paid" ||
                      paymentSubLabel === "Paid with gift card"
                      ? "inline-flex w-fit items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800"
                      : "text-muted-foreground",
                  )}
                >
                  {paymentSubLabel}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-primary-100 bg-card p-5 shadow-xs sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Bill summary
          </p>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular-nums">{fmt(order.subtotalMinor)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="tabular-nums">{fmt(order.deliveryFeeMinor)}</dd>
            </div>
            {discountAdjustments.length ? (
              discountAdjustments.map((line) => (
                <div
                  key={line.code}
                  className="flex justify-between text-green-700"
                >
                  <dt>{line.name}</dt>
                  <dd className="tabular-nums">-{fmt(line.amountMinor)}</dd>
                </div>
              ))
            ) : order.discountMinor > 0 ? (
              <div className="flex justify-between text-green-700">
                <dt>Discount</dt>
                <dd className="tabular-nums">-{fmt(order.discountMinor)}</dd>
              </div>
            ) : null}
            {feeAdjustments.length ? (
              feeAdjustments.map((line) => (
                <div key={line.code} className="flex justify-between">
                  <dt className="text-muted-foreground">{line.name}</dt>
                  <dd className="tabular-nums">{fmt(line.amountMinor)}</dd>
                </div>
              ))
            ) : order.feeMinor > 0 ? (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Fees</dt>
                <dd className="tabular-nums">{fmt(order.feeMinor)}</dd>
              </div>
            ) : null}
            {taxAdjustments.length ? (
              taxAdjustments.map((line) => (
                <div key={line.code} className="flex justify-between">
                  <dt className="text-muted-foreground">{line.name}</dt>
                  <dd className="tabular-nums">{fmt(line.amountMinor)}</dd>
                </div>
              ))
            ) : order.taxMinor > 0 ? (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{order.taxLabel}</dt>
                <dd className="tabular-nums">{fmt(order.taxMinor)}</dd>
              </div>
            ) : null}
            {donationAdjustments.length ? (
              donationAdjustments.map((line) => (
                <div key={line.code} className="flex justify-between">
                  <dt className="text-muted-foreground">{line.name}</dt>
                  <dd className="tabular-nums">{fmt(line.amountMinor)}</dd>
                </div>
              ))
            ) : order.donationMinor > 0 ? (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Food bank donation</dt>
                <dd className="tabular-nums">{fmt(order.donationMinor)}</dd>
              </div>
            ) : null}
            <div className="mt-1 flex items-center justify-between border-t border-primary-100 pt-2.5">
              <dt className="text-base font-semibold">Total</dt>
              <dd className="text-lg font-extrabold tabular-nums">
                {fmt(order.totalMinor)}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ── Timeline ──       {orderDetails.events.length ? (
        <section className="mt-3 rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Timeline
          </p>
          <ol className="mt-4 space-y-4">
            {orderDetails.events.map((event, idx) => {
              const cfg = STATUS_CONFIG[event.status];
              const isLast = idx === orderDetails.events.length - 1;
              return (
                <li key={event.id} className="relative flex gap-3">
                  {!isLast ? (
                    <span className="absolute left-[11px] top-6 h-[calc(100%-8px)] w-px bg-primary-100" />
                  ) : null}
                  <span
                    className={`relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${cfg.bg}`}
                  >
                    <span className={`size-2 rounded-full ${cfg.color} bg-current`} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold leading-tight">{cfg.label}</p>
                      <time className="text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat(locale, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(event.createdAt))}
                      </time>
                    </div>
                    {event.note ? (
                      <p className="mt-1 text-xs text-muted-foreground">{event.note}</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      */}
      {/* ── Actions ── */}
      <div className="mt-4 mb-6 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button asChild className="h-11 rounded-2xl text-primary-foreground sm:flex-1">
          <Link href={`/outlets/${outlet.code}`}>Back to menu</Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-11 rounded-2xl sm:flex-1"
        >
          <Link href="/">Track another order</Link>
        </Button>
      </div>
    </div>
  );
}
