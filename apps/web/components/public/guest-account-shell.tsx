"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  BadgePercent,
  Bell,
  ChevronRight,
  CreditCard,
  Gift,
  Headphones,
  Heart,
  HelpCircle,
  Info,
  MapPin,
  Receipt,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { FEEDBACK_MAILTO, SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/support-contact";
import { cn } from "@/lib/utils";

type GuestAccountShellProps = {
  market: string;
};

type ProfileRow = {
  href: string;
  label: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
};

const ACCOUNT_ROWS: ProfileRow[] = [
  { href: "/orders", label: "Your orders", hint: "Track & reorder", icon: Receipt },
  { href: "/", label: "Order again", hint: "From past kitchens", icon: Sparkles },
  { href: "/search", label: "Favourite outlets", hint: "Saved for you", icon: Heart },
  { href: "/account/addresses", label: "Saved addresses", hint: "Home, work & more", icon: MapPin },
  { href: "/pay", label: "Payment methods", hint: "UPI, cards & wallets", icon: CreditCard },
  { href: "/login", label: "Notifications", hint: "Order & offers", icon: Bell },
];

const SUPPORT_ROWS: ProfileRow[] = [
  { href: SUPPORT_MAILTO, label: "Help & support", hint: SUPPORT_EMAIL, icon: HelpCircle },
  { href: FEEDBACK_MAILTO, label: "Send feedback", hint: "We read every note", icon: Headphones },
  { href: "/login", label: "About", hint: "App version & legal", icon: Info },
];

function ProfileRowLink({ row }: { row: ProfileRow }) {
  const Icon = row.icon;
  const className =
    "flex min-h-[3.25rem] items-center gap-3.5 rounded-2xl px-1 py-2 transition-colors hover:bg-primary-50 active:bg-primary-100";
  const content = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 ring-1 ring-primary-200">
        <Icon className="size-[1.15rem]" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[0.9375rem] font-semibold leading-tight text-stone-900">{row.label}</span>
        {row.hint ? (
          <span className="mt-0.5 block text-xs font-medium text-stone-500">{row.hint}</span>
        ) : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-stone-400" strokeWidth={2.25} />
    </>
  );

  if (row.href.startsWith("mailto:")) {
    return (
      <a href={row.href} className={className}>
        {content}
      </a>
    );
  }

  return (
    <Link href={row.href} className={className}>
      {content}
    </Link>
  );
}

export function GuestAccountShell({ market }: GuestAccountShellProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-3 sm:px-6 sm:py-8">
      {/* Profile header */}
      <section className="relative overflow-hidden rounded-3xl border border-primary-200 bg-gradient-to-b from-primary-50 to-white shadow-sm">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-[22rem] rounded-full bg-primary-300/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-12 size-[18rem] rounded-full bg-primary-400/15 blur-3xl"
        />
        <div className="relative z-10 p-5 sm:p-6 lg:p-7">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between lg:gap-10">
            <div className="flex flex-1 items-start gap-4 sm:gap-5">
              <div className="relative shrink-0">
                <div className="flex size-[4.25rem] items-center justify-center rounded-full bg-white text-primary-600 ring-1 ring-primary-200 shadow-sm sm:size-[4.5rem] lg:size-[4.75rem]">
                  <UserRound className="size-9 sm:size-10" strokeWidth={1.5} />
                </div>
                <span
                  aria-hidden
                  className="absolute bottom-0.5 right-0.5 size-2.5 rounded-full border-2 border-white bg-primary-500 shadow-sm"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-2.5 pt-0.5">
                <div>
                  <p className="text-[0.8125rem] font-medium text-stone-500">Profile</p>
                  <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-stone-900 sm:text-[1.375rem] lg:text-2xl">
                    Guest
                  </h1>
                </div>
                <p className="max-w-[40ch] text-sm leading-relaxed text-stone-600 sm:text-[0.9375rem]">
                  Sign in to sync orders, addresses &amp; payments across devices.
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 shadow-xs">
                    <MapPin className="size-3.5 text-primary-600" strokeWidth={2} />
                    {market}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 shadow-xs">
                    <ShieldCheck className="size-3.5 text-primary-600" strokeWidth={2} />
                    Secure checkout
                  </span>
                </div>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2.5 sm:max-w-[13.5rem] sm:self-stretch sm:justify-center lg:max-w-[15rem]">
              <Button asChild className="h-10 w-full rounded-full font-semibold shadow-none">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-10 w-full rounded-full border-primary-300 bg-white font-medium text-stone-900 hover:bg-primary-50"
              >
                <Link href="/signup">Create account</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-10 w-full rounded-full border-primary-200 bg-white font-semibold text-primary-800 hover:bg-primary-50"
              >
                <a href={SUPPORT_MAILTO}>Help &amp; support</a>
              </Button>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-primary-200 bg-white px-1 py-1 shadow-inner sm:mt-7">
            <div className="grid grid-cols-3 divide-x divide-primary-200">
              {[
                { k: "Orders", v: "—", sub: "this month" },
                { k: "Saved", v: "3", sub: "kitchens" },
                { k: "Rewards", v: "₹0", sub: "to unlock" },
              ].map((stat) => (
                <div key={stat.k} className="px-2 py-3.5 text-center sm:px-4 sm:py-4">
                  <p className="text-[0.8125rem] font-medium text-stone-500">{stat.k}</p>
                  <p className="mt-1.5 text-lg font-semibold tabular-nums tracking-tight text-stone-900 sm:text-xl">
                    {stat.v}
                  </p>
                  <p className="mt-0.5 text-[0.6875rem] leading-snug text-stone-500">{stat.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-2 lg:gap-6 lg:items-start">
        <div className="space-y-4">
          {/* Membership */}
          <section className="overflow-hidden rounded-2xl border border-primary-200 bg-gradient-to-r from-primary-100 via-primary-50 to-primary-100 p-4 shadow-sm lg:p-5">
            <div className="flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 text-white shadow-md">
                <Gift className="size-5" strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-extrabold text-stone-900">Daddy&apos;s Plus</p>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-primary-500/20 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-primary-800">
                    <BadgePercent className="size-3" strokeWidth={2.5} />
                    Extra off
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium leading-relaxed text-stone-700">
                  Free delivery above a minimum, priority support &amp; member-only drops. Static preview — perks wire up after sign-in.
                </p>
              </div>
              <ChevronRight className="mt-1 size-4 shrink-0 text-stone-500" />
            </div>
          </section>

          {/* Wallet */}
          <section className="rounded-2xl border border-primary-200 bg-white p-4 shadow-xs lg:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 ring-1 ring-primary-200 shadow-xs">
                  <Wallet className="size-[1.15rem]" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900">Daddy&apos;s Money</p>
                  <p className="text-xs font-medium text-stone-500">Balance · refunds · cashback</p>
                </div>
              </div>
              <Button asChild variant="ghost" size="sm" className="shrink-0 rounded-full font-semibold text-primary-600 hover:bg-primary-100">
                <Link href="/login">Add money</Link>
              </Button>
            </div>
          </section>

          <section className="rounded-2xl border border-primary-200 bg-card px-2 py-2 shadow-xs lg:px-3">
            <p className="px-3 pb-1 pt-2 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-stone-500">
              Support &amp; more
            </p>
            <div className="divide-y divide-primary-100">
              {SUPPORT_ROWS.map((row) => (
                <ProfileRowLink key={row.label} row={row} />
              ))}
              <button
                type="button"
                className="flex min-h-[3.25rem] w-full items-center gap-3.5 rounded-2xl px-1 py-2 text-left transition-colors hover:bg-primary-50 active:bg-primary-100"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 ring-1 ring-primary-200">
                  <Settings className="size-[1.15rem]" strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.9375rem] font-semibold leading-tight text-stone-900">Settings</span>
                  <span className="mt-0.5 block text-xs font-medium text-stone-500">Language, theme &amp; privacy</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-stone-400" strokeWidth={2.25} />
              </button>
            </div>
          </section>
        </div>

        <div className="space-y-3 lg:space-y-4">
          <section className="rounded-2xl border border-primary-200 bg-card px-2 py-2 shadow-xs lg:px-3">
            <p className="px-3 pb-1 pt-2 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-stone-500">
              Account
            </p>
            <div className="divide-y divide-primary-100">
              {ACCOUNT_ROWS.map((row) => (
                <ProfileRowLink key={row.label} row={row} />
              ))}
            </div>
          </section>
        </div>
      </div>

      <Separator className="my-6 bg-primary-200 lg:my-8" />

      {/* Recent activity teaser */}
      <section>
        <div className="flex items-end justify-between gap-2 px-0.5">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-stone-900">Recent activity</h2>
            <p className="mt-0.5 text-xs font-medium text-stone-500">Sample orders — sign in for your history</p>
          </div>
          <Link
            href="/orders"
            className="shrink-0 text-xs font-bold text-primary-600 underline-offset-4 hover:underline"
          >
            See all
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {[
            { id: "1", title: "London Central", sub: "Delivery · 3 items", amt: "£24.99" },
            { id: "2", title: "London Central", sub: "Pre order · 2 items", amt: "£18.99" },
            { id: "3", title: "London Central", sub: "Take Away · 4 items", amt: "£42.00" },
          ].map((card) => (
            <div
              key={card.id}
              className={cn(
                "min-h-0 rounded-2xl border border-primary-100 bg-card p-3.5 shadow-sm sm:p-4",
                "ring-1 ring-stone-900/5",
              )}
            >
              <p className="text-[0.65rem] font-bold uppercase tracking-wide text-stone-500">Order</p>
              <p className="mt-1 line-clamp-1 text-sm font-bold text-stone-900">{card.title}</p>
              <p className="mt-0.5 line-clamp-2 text-[0.6875rem] font-medium text-stone-600">{card.sub}</p>
              <p className="mt-2 text-sm font-extrabold text-primary-600">{card.amt}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
