"use client";

import { Anton } from "next/font/google";

import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

const chip = Anton({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

/** In-browser sample rows — no sign-in, no API. */
export const STATIC_ORDER_DEMOS: Array<{
  id: string;
  orderNumber: string;
  outletName: string;
  summary: string;
  meta: string;
  totalMinor: number;
  currency: string;
}> = [
  {
    id: "static-1",
    orderNumber: "DK-482193",
    outletName: "London Central",
    summary: "Delivery · Lunch slot",
    meta: "Tue 22 Apr · 12:40 · UPI · 3 items",
    totalMinor: 2499,
    currency: "GBP",
  },
  {
    id: "static-2",
    orderNumber: "DK-771044",
    outletName: "London Central",
    summary: "Pre order · Collect at restaurant",
    meta: "Mon 21 Apr · 17:20 · Card · 2 items",
    totalMinor: 1899,
    currency: "GBP",
  },
  {
    id: "static-3",
    orderNumber: "DK-903112",
    outletName: "London Central",
    summary: "Take Away",
    meta: "Sun 20 Apr · 19:05 · Paid at table · 4 items",
    totalMinor: 4200,
    currency: "GBP",
  },
];

export function StaticOrdersDemoList({
  locale,
  title = "Sample orders",
  subtitle = "Illustrative — no sign-in required.",
}: {
  locale: string;
  title?: string;
  subtitle?: string;
}) {
  return (
    <section className="space-y-3">
      <div>
        <p
          className={cn(
            chip.className,
            "text-[0.65rem] tracking-[0.18em] text-muted-foreground",
          )}
        >
          {title}
        </p>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <ul className="space-y-3">
        {STATIC_ORDER_DEMOS.map((o) => (
          <li
            key={o.id}
            className="rounded-2xl border border-dashed border-primary-200/90 bg-primary-50/40 p-4 sm:p-5"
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
                  {o.summary}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">{o.meta}</p>
              </div>
              <p className="text-lg font-extrabold text-primary">
                {formatMoney(o.totalMinor, o.currency, locale)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
