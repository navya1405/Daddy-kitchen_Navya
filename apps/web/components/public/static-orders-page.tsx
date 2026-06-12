"use client";

import { Anton, Fraunces, Unbounded } from "next/font/google";

import { OrdersLineRating } from "@/components/public/orders-line-rating";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

const STATIC_ORDERS = [
  {
    id: "demo-1",
    orderNumber: "DK-482193",
    outlet: "London Central",
    summary: "Delivery · Lunch slot",
    meta: "Tue 22 Apr · 12:40 · UPI · 3 items",
    status: "Arriving",
    eta: "12 min",
    progress: "w-3/4",
    totalMinor: 2499,
    currency: "GBP",
    lineItems: [
      { id: "li-1a", name: "Peri peri chicken wrap", category: "Loaded wraps" },
      { id: "li-1b", name: "Masala loaded fries", category: "Street bites" },
      { id: "li-1c", name: "Berry protein smoothie", category: "Smoothies" },
    ],
  },
  {
    id: "demo-2",
    orderNumber: "DK-771044",
    outlet: "London Central",
    summary: "Pre order · Collect at restaurant",
    meta: "Mon 21 Apr · 17:20 · Card · 2 items",
    status: "Collected",
    eta: "Completed",
    progress: "w-full",
    totalMinor: 1899,
    currency: "GBP",
    lineItems: [
      { id: "li-2a", name: "Paneer tikka platter", category: "Tandoor" },
      { id: "li-2b", name: "Butter naan", category: "Breads & rice" },
    ],
  },
  {
    id: "demo-3",
    orderNumber: "DK-903112",
    outlet: "London Central",
    summary: "Take Away",
    meta: "Sun 20 Apr · 19:05 · Paid at table · 4 items",
    status: "Completed",
    eta: "Closed",
    progress: "w-full",
    totalMinor: 4200,
    currency: "GBP",
    lineItems: [
      { id: "li-3a", name: "Butter chicken masala", category: "Curries" },
      { id: "li-3b", name: "Dal makhani", category: "Curries" },
      { id: "li-3c", name: "Jeera rice", category: "Breads & rice" },
      { id: "li-3d", name: "Garlic naan", category: "Breads & rice" },
    ],
  },
] as const;

const pageHeadline = Unbounded({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  adjustFontFallback: true,
});

const pageEyebrow = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  adjustFontFallback: true,
});

const pageChip = Anton({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

export function StaticOrdersPage() {
  const locale = "en-GB";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-primary-300/35 bg-gradient-to-br from-primary via-primary-500 to-primary-600 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.35)] ring-1 ring-primary-950/10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_42%),radial-gradient(circle_at_bottom_left,rgba(124,45,18,0.26),transparent_48%)]"
        />

        <div className="relative z-10 p-5 sm:p-6 md:p-7">
          <header className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <p
                className={cn(
                  pageEyebrow.className,
                  "text-[0.88rem] font-semibold italic leading-none tracking-[0.04em] text-primary-foreground/95 sm:text-[0.96rem]",
                )}
              >
                Your activity
              </p>
              <span
                className={cn(
                  pageChip.className,
                  "inline-flex items-center rounded-full border border-white/35 bg-white/12 px-3 py-1 text-[0.64rem] uppercase tracking-[0.16em] text-primary-foreground",
                )}
              >
                Static demo
              </span>
            </div>

            <h1
              className={cn(
                pageHeadline.className,
                "text-[1.55rem] font-extrabold uppercase leading-[0.9] tracking-[0.035em] text-primary-foreground sm:text-[2rem] md:text-[2.35rem]",
              )}
            >
              Your orders
            </h1>

            <div className="h-px w-full max-w-sm bg-gradient-to-r from-white/75 via-white/30 to-transparent" />
          </header>
        </div>
      </section>

      <ul className="mt-4 space-y-3">
        {STATIC_ORDERS.map((order) => (
          <li
            key={order.id}
            className="group relative overflow-hidden rounded-3xl border border-primary-100 bg-card p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-5"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute right-0 top-0 h-24 w-24 rounded-bl-[2rem] bg-gradient-to-bl from-primary/15 via-primary/5 to-transparent"
            />
            <div className="relative z-10">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p
                    className={cn(
                      pageChip.className,
                      "text-[0.66rem] tracking-[0.18em] text-primary",
                    )}
                  >
                    {order.orderNumber}
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-primary-950">
                    {order.outlet}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold text-primary">
                    {formatMoney(order.totalMinor, order.currency, locale)}
                  </p>
                  <p className="text-xs text-muted-foreground">{order.eta}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-[0.67rem] font-semibold uppercase tracking-wide text-primary-900">
                  {order.status}
                </span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[0.67rem] font-semibold uppercase tracking-wide text-emerald-700">
                  Priority support
                </span>
                <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[0.67rem] font-semibold uppercase tracking-wide text-sky-700">
                  Track live
                </span>
              </div>

              <p className="mt-3 text-sm font-medium text-foreground">
                {order.summary}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{order.meta}</p>

              <div className="mt-4">
                <div className="h-2 w-full overflow-hidden rounded-full bg-primary-100">
                  <div
                    className={cn(
                      "h-full rounded-full bg-gradient-to-r from-primary to-primary-400",
                      order.progress,
                    )}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Kitchen accepted</span>
                  <span>Packed</span>
                  <span>Handoff</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="rounded-xl border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-900 transition hover:bg-primary-100"
                >
                  Reorder
                </button>
                <button
                  type="button"
                  className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-muted"
                >
                  View details
                </button>
                <button
                  type="button"
                  className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-muted"
                >
                  Invoice
                </button>
              </div>

              <div className="mt-5 space-y-4 border-t border-primary-100 pt-5">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
                  Items in this order
                </p>
                <ul className="space-y-3">
                  {order.lineItems.map((line) => (
                    <li key={line.id}>
                      <p className="text-sm font-bold text-foreground">
                        {line.name}
                      </p>
                      <OrdersLineRating
                        orderId={order.id}
                        lineItemId={line.id}
                        dishName={line.name}
                        categoryName={line.category}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
