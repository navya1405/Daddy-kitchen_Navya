"use client";

import Link from "next/link";
import { CheckIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

import { KdsBackCompletedLink } from "@/components/kds/kds-main-chrome";
import { KDS_BASE_PATH } from "@/components/kds/kds-routes";

type Props = {
  slug: string;
};

/**
 * Canonical “Completed — View Detail” UX for DK-4816; other refs show a thinner template.
 */

export function KdsCompletedDetailScreen({ slug }: Props) {
  const canonical = slug.toLowerCase() === "dk-4816";

  if (!canonical) {
    return (
      <div className="px-4 py-12 md:px-8">
        <KdsBackCompletedLink />
        <div className="mx-auto mt-10 max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold">Order #{slug}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Drill-down blueprint is wired for DK-4816 demo content. Connected
            rows still open this route with live IDs.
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

  return (
    <div className="px-4 pb-16 pt-6 md:px-8 md:pb-24">
      <KdsBackCompletedLink />

      <div className="mx-auto mt-8 grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold">#DK-4816</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                <CheckIcon className="size-3.5" />
                Completed
              </span>
            </div>
            <dl className="mt-4 grid gap-2 text-sm text-muted-foreground">
              <div className="flex flex-wrap gap-2">
                <dt className="font-semibold text-foreground">Placed:</dt>
                <dd>14:12</dd>
              </div>
              <div className="flex flex-wrap gap-2">
                <dt className="font-semibold text-foreground">Ready:</dt>
                <dd>14:24</dd>
              </div>
              <div className="flex flex-wrap gap-2">
                <dt className="font-semibold text-foreground">Elapsed:</dt>
                <dd className="font-bold text-emerald-700 tabular-nums">
                  12:44
                </dd>
              </div>
              <div className="flex flex-wrap gap-2">
                <dt className="font-semibold text-foreground">Fulfillment:</dt>
                <dd className="text-foreground">Counter Collection</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Order Items
            </p>
            <p className="mt-4 text-lg font-bold">3 × Chef Special Thali</p>
            <p className="mt-3 text-sm font-medium leading-relaxed text-primary">
              Note: Nut allergy on 1 guest — no garnish on Thali. Separate
              serving.
            </p>
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Customer
            </p>
            <dl className="mt-3 grid gap-2 text-sm">
              {[
                ["Name", "Aisha Khan"],
                ["Phone", "+44 7700 900456"],
                ["Email", "aisha@example.com"],
                ["Type", "Walk-in — Table 7"],
              ].map(([k, v]) => (
                <div key={`${k}-${v}`} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Fulfillment
            </p>
            <dl className="mt-3 grid gap-2 text-sm">
              {[
                ["Type", "Walk-in / Take Away"],
                ["Table", "Table 7"],
                ["Guests", "4"],
              ].map(([k, v]) => (
                <div key={`${k}-${v}-f`} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-2xl border border-amber-300/70 bg-amber-50 px-6 py-4 text-sm text-amber-950">
            <p className="text-[11px] font-bold tracking-[0.2em] uppercase">
              Special instructions
            </p>
            <p className="mt-2 font-medium">
              Table 7 — Nut allergy on 1 guest. No garnish on Thali.
            </p>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Order Timeline
            </p>
            <ul className="relative mt-4 space-y-4 border-l border-dashed border-border ps-6 text-sm">
              {[
                { t: "14:12", l: "Order accepted", hue: "bg-emerald-500" },
                { t: "14:14", l: "Preparation started", hue: "bg-emerald-500" },
                { t: "14:24", l: "Marked Ready", hue: "bg-emerald-500" },
                { t: "14:25", l: "Sent to Counter", hue: "bg-primary" },
              ].map((row) => (
                <li key={row.t} className="relative">
                  <span
                    className={`absolute -left-[27px] top-2 size-2.5 rounded-full ${row.hue}`}
                  />
                  <p className="font-bold tabular-nums">{row.t}</p>
                  <p className="text-muted-foreground">{row.l}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Handoff summary
            </p>
            <dl className="mt-4 grid gap-2 text-sm">
              {[
                ["Method", "Counter Collection"],
                ["Confirmed by", "Counter Staff — Station 2"],
                ["Time", "14:25"],
              ].map(([k, v]) => (
                <div key={`${k}-${v}-h`} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-semibold text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-2xl border border-[#E8DDCB] bg-white p-6 shadow-sm">
            <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
              Payment
            </p>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Method</dt>
                <dd className="font-semibold">Apple Pay</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Status</dt>
                <dd className="font-bold text-emerald-700">Paid</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-bold">{formatMoney(5400, "GBP", "en-GB")}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Transaction</dt>
                <dd className="font-semibold tracking-tight tabular-nums">
                  TXN-9824-XK
                </dd>
              </div>
            </dl>
          </section>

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
