"use client";

import { Anton, Fraunces, Unbounded } from "next/font/google";
import { useEffect } from "react";

import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { StaticOrdersDemoList } from "@/components/public/static-orders-demos";
import { useEtaMs } from "@/lib/use-eta-countdown";
import {
  useLiveOrder,
  useOrderHistory,
  usePublicOrdersStore,
} from "@/stores/public-orders";

const head = Unbounded({
  subsets: ["latin"],
  weight: ["600", "700"],
  adjustFontFallback: true,
});

const accent = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["italic"],
  adjustFontFallback: true,
});

const chip = Anton({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

function formatClock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function formatPlaced(isoMs: number, locale: string): string {
  const loc = locale.startsWith("en-IN") ? "en-IN" : "en-GB";
  return new Date(isoMs).toLocaleString(loc, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function OrdersHubList({ locale }: { locale: string }) {
  const history = useOrderHistory();
  const liveOrder = useLiveOrder();
  const clearLive = usePublicOrdersStore((s) => s.clearLiveOrder);
  const etaLeft = useEtaMs(liveOrder?.etaAt);
  const pastOnly =
    liveOrder && etaLeft > 0
      ? history.filter((o) => o.id !== liveOrder.id)
      : history;

  useEffect(() => {
    if (liveOrder && etaLeft <= 0) {
      clearLive();
    }
  }, [liveOrder, etaLeft, clearLive]);

  return (
    <div className="space-y-6">
      <header className="space-y-2 text-center sm:text-left">
        <p
          className={cn(
            accent.className,
            "text-sm font-semibold italic text-primary sm:text-base",
          )}
        >
          Prep line
        </p>
        <h1
          className={cn(
            head.className,
            "text-2xl font-extrabold uppercase tracking-[0.04em] text-primary-950 sm:text-3xl",
          )}
        >
          Your orders
        </h1>
        <p className="text-sm text-muted-foreground">
          Cart checkouts show up on top. Sample rows below are always visible —
          no sign-in.
        </p>
      </header>

      {liveOrder && etaLeft > 0 ? (
        <section className="relative overflow-hidden rounded-3xl border border-primary-400/35 bg-primary p-5 text-primary-foreground shadow-lg ring-1 ring-primary-950/15 sm:p-6">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.12] via-transparent to-primary-950/25" />
          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p
                  className={cn(
                    chip.className,
                    "text-[0.65rem] tracking-[0.2em] text-white/85",
                  )}
                >
                  On the way
                </p>
                <p
                  className={cn(
                    head.className,
                    "mt-1 text-xl font-bold uppercase tracking-wide",
                  )}
                >
                  {liveOrder.outletName}
                </p>
                <p className="text-sm text-white/90">
                  {liveOrder.fulfillmentSummary}
                </p>
              </div>
              <span
                className={cn(
                  chip.className,
                  "rounded-full border border-white/35 bg-white/10 px-3 py-1.5 text-xs tracking-[0.14em]",
                )}
              >
                {liveOrder.orderNumber}
              </span>
            </div>
            <div className="h-0.5 max-w-xs rounded-full bg-gradient-to-r from-white/80 via-white/35 to-transparent" />
            <p
              className={cn(
                head.className,
                "text-3xl font-extrabold tabular-nums sm:text-4xl",
              )}
            >
              {formatClock(etaLeft)}
            </p>
            <p className={cn(accent.className, "text-sm italic text-white/90")}>
              Est. handoff window · kitchen is on it
            </p>
            <button
              type="button"
              onClick={() => clearLive()}
              className="text-xs font-semibold text-white/80 underline-offset-2 hover:text-white hover:underline"
            >
              Dismiss banner
            </button>
          </div>
        </section>
      ) : null}

      {pastOnly.length > 0 ? (
        <ul className="space-y-3">
          {pastOnly.map((o) => (
            <li
              key={o.id}
              className="rounded-2xl border border-primary-100 bg-card p-4 shadow-xs sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p
                    className={cn(
                      chip.className,
                      "text-[0.65rem] tracking-[0.18em] text-primary",
                    )}
                  >
                    {o.orderNumber}
                  </p>
                  <p className="mt-1 font-bold text-primary-950">
                    {o.outletName}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {o.fulfillmentSummary}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {formatPlaced(o.placedAt, locale)} · {o.paymentMethodLabel}{" "}
                    · {o.itemCount} item{o.itemCount === 1 ? "" : "s"}
                  </p>
                </div>
                <p className="text-lg font-extrabold text-primary">
                  {formatMoney(o.totalMinor, o.currency, locale)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : pastOnly.length === 0 && (!liveOrder || etaLeft <= 0) ? (
        <p className="text-sm text-muted-foreground">
          No orders on this device yet. Confirm an order from your cart to see
          it listed above the samples.
        </p>
      ) : null}

      <StaticOrdersDemoList locale={locale} />
    </div>
  );
}
