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
import { cn } from "@/lib/utils";

type GuestAccountShellProps = {
  market: string;
};

type ProfileRow = {
  href: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
};

const ACCOUNT_ROWS: ProfileRow[] = [
  { href: "/orders", label: "Your orders", hint: "Track & reorder", icon: Receipt },
  { href: "/", label: "Order again", hint: "From past kitchens", icon: Sparkles },
  { href: "/search", label: "Favourite outlets", hint: "Saved for you", icon: Heart },
  { href: "/search", label: "Saved addresses", hint: "Home, work & more", icon: MapPin },
  { href: "/pay", label: "Payment methods", hint: "UPI, cards & wallets", icon: CreditCard },
  { href: "/login", label: "Notifications", hint: "Order & offers", icon: Bell },
];

const SUPPORT_ROWS: ProfileRow[] = [
  { href: "/login", label: "Help centre", hint: "FAQs & chat", icon: HelpCircle },
  { href: "/login", label: "Send feedback", hint: "We read every note", icon: Headphones },
  { href: "/login", label: "About", hint: "App version & legal", icon: Info },
];

function ProfileRowLink({ row }: { row: ProfileRow }) {
  const Icon = row.icon;
  return (
    <Link
      href={row.href}
      className="flex min-h-[3.25rem] items-center gap-3.5 rounded-2xl px-1 py-2 transition-colors hover:bg-orange-50/90 active:bg-orange-100/80 dark:hover:bg-orange-950/35 dark:active:bg-orange-950/50"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-primary ring-1 ring-orange-100/80 dark:bg-orange-950/40 dark:ring-orange-900/50">
        <Icon className="size-[1.15rem]" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[0.9375rem] font-semibold leading-tight text-orange-950 dark:text-orange-50">{row.label}</span>
        {row.hint ? (
          <span className="mt-0.5 block text-xs font-medium text-orange-800/65 dark:text-orange-200/65">{row.hint}</span>
        ) : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-orange-400 dark:text-orange-500" strokeWidth={2.25} />
    </Link>
  );
}

export function GuestAccountShell({ market }: GuestAccountShellProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-3 sm:px-6 sm:py-8">
      {/* Profile header — orange-only palette, soft surfaces */}
      <section className="relative overflow-hidden rounded-3xl border border-orange-200/70 bg-gradient-to-b from-orange-50 via-orange-50/90 to-orange-100/40 shadow-sm ring-1 ring-orange-900/[0.06] dark:from-orange-950/80 dark:via-orange-950/60 dark:to-orange-950/40 dark:border-orange-800/50">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-[22rem] rounded-full bg-orange-400/15 blur-3xl dark:bg-orange-500/20"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-12 size-[18rem] rounded-full bg-primary/10 blur-3xl dark:bg-primary/15"
        />
        <div className="relative z-10 p-5 sm:p-6 lg:p-7">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between lg:gap-10">
            <div className="flex flex-1 items-start gap-4 sm:gap-5">
              <div className="relative shrink-0">
                <div className="flex size-[4.25rem] items-center justify-center rounded-full bg-white/80 text-primary ring-1 ring-orange-200/80 shadow-sm sm:size-[4.5rem] lg:size-[4.75rem] dark:bg-orange-900/40 dark:ring-orange-700/50">
                  <UserRound className="size-9 sm:size-10" strokeWidth={1.5} />
                </div>
                <span
                  aria-hidden
                  className="absolute bottom-0.5 right-0.5 size-2.5 rounded-full border-2 border-orange-50 bg-orange-500 shadow-sm dark:border-orange-950"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-2.5 pt-0.5">
                <div>
                  <p className="text-[0.8125rem] font-medium text-orange-800/70 dark:text-orange-200/75">Profile</p>
                  <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-orange-950 dark:text-orange-50 sm:text-[1.375rem] lg:text-2xl">
                    Guest
                  </h1>
                </div>
                <p className="max-w-[40ch] text-sm leading-relaxed text-orange-900/70 dark:text-orange-100/70 sm:text-[0.9375rem]">
                  Sign in to sync orders, addresses &amp; payments across devices.
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/60 bg-white/70 px-3 py-1.5 text-xs font-medium text-orange-950 shadow-xs dark:border-orange-800/60 dark:bg-orange-900/35 dark:text-orange-50">
                    <MapPin className="size-3.5 text-primary" strokeWidth={2} />
                    {market}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/60 bg-white/70 px-3 py-1.5 text-xs font-medium text-orange-950 shadow-xs dark:border-orange-800/60 dark:bg-orange-900/35 dark:text-orange-50">
                    <ShieldCheck className="size-3.5 text-primary" strokeWidth={2} />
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
                className="h-10 w-full rounded-full border-orange-300/90 bg-white/60 font-medium text-orange-950 hover:bg-orange-100/50 dark:border-orange-700 dark:bg-orange-900/30 dark:text-orange-50 dark:hover:bg-orange-900/50"
              >
                <Link href="/signup">Create account</Link>
              </Button>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-orange-200/50 bg-white/50 px-1 py-1 shadow-inner dark:border-orange-800/40 dark:bg-orange-900/25 sm:mt-7">
            <div className="grid grid-cols-3 divide-x divide-orange-200/60 dark:divide-orange-800/50">
              {[
                { k: "Orders", v: "—", sub: "this month" },
                { k: "Saved", v: "3", sub: "kitchens" },
                { k: "Rewards", v: "₹0", sub: "to unlock" },
              ].map((stat) => (
                <div key={stat.k} className="px-2 py-3.5 text-center sm:px-4 sm:py-4">
                  <p className="text-[0.8125rem] font-medium text-orange-800/65 dark:text-orange-200/70">{stat.k}</p>
                  <p className="mt-1.5 text-lg font-semibold tabular-nums tracking-tight text-orange-950 dark:text-orange-50 sm:text-xl">
                    {stat.v}
                  </p>
                  <p className="mt-0.5 text-[0.6875rem] leading-snug text-orange-800/60 dark:text-orange-200/65">{stat.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-2 lg:gap-6 lg:items-start">
        <div className="space-y-4">
          {/* Membership — orange tier banner */}
          <section className="overflow-hidden rounded-2xl border border-orange-200/80 bg-gradient-to-r from-orange-100/90 via-orange-50 to-orange-100/70 p-4 shadow-sm dark:from-orange-950/50 dark:via-orange-950/35 dark:to-orange-950/45 dark:border-orange-800/50 lg:p-5">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 text-white shadow-md">
            <Gift className="size-5" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-extrabold text-orange-950 dark:text-orange-50">Daddy&apos;s Plus</p>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-500/20 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-orange-900 dark:text-orange-100">
                <BadgePercent className="size-3" strokeWidth={2.5} />
                Extra off
              </span>
            </div>
            <p className="mt-1 text-xs font-medium leading-relaxed text-orange-900/75 dark:text-orange-100/75">
              Free delivery above a minimum, priority support &amp; member-only drops. Static preview — perks wire up after sign-in.
            </p>
          </div>
          <ChevronRight className="mt-1 size-4 shrink-0 text-orange-600/50 dark:text-orange-400/50" />
        </div>
      </section>

          {/* Wallet — orange accent */}
          <section className="rounded-2xl border border-orange-200/70 bg-orange-50/50 p-4 shadow-xs dark:border-orange-800/50 dark:bg-orange-950/30 lg:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-white text-primary ring-1 ring-orange-200/80 shadow-xs dark:bg-orange-900/40 dark:ring-orange-700/50">
              <Wallet className="size-[1.15rem]" strokeWidth={2} />
            </div>
            <div>
              <p className="text-sm font-bold text-orange-950 dark:text-orange-50">Daddy&apos;s Money</p>
              <p className="text-xs font-medium text-orange-800/70 dark:text-orange-200/65">Balance · refunds · cashback</p>
            </div>
          </div>
          <Button asChild variant="ghost" size="sm" className="shrink-0 rounded-full font-semibold text-primary hover:bg-orange-100/80 dark:hover:bg-orange-900/40">
            <Link href="/login">Add money</Link>
          </Button>
        </div>
      </section>

          <section className="rounded-2xl border border-orange-200/60 bg-card px-2 py-2 shadow-xs dark:border-orange-900/40 lg:px-3">
            <p className="px-3 pb-1 pt-2 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-orange-800/70 dark:text-orange-200/65">
              Support &amp; more
            </p>
            <div className="divide-y divide-orange-100 dark:divide-orange-950/50">
              {SUPPORT_ROWS.map((row) => (
                <ProfileRowLink key={row.label} row={row} />
              ))}
              <button
                type="button"
                className="flex min-h-[3.25rem] w-full items-center gap-3.5 rounded-2xl px-1 py-2 text-left transition-colors hover:bg-orange-50/90 active:bg-orange-100/80 dark:hover:bg-orange-950/35 dark:active:bg-orange-950/50"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-primary ring-1 ring-orange-100/80 dark:bg-orange-950/40 dark:ring-orange-900/50">
                  <Settings className="size-[1.15rem]" strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.9375rem] font-semibold leading-tight text-orange-950 dark:text-orange-50">Settings</span>
                  <span className="mt-0.5 block text-xs font-medium text-orange-800/65 dark:text-orange-200/65">Language, theme &amp; privacy</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-orange-400 dark:text-orange-500" strokeWidth={2.25} />
              </button>
            </div>
          </section>
        </div>

        <div className="space-y-3 lg:space-y-4">
          <section className="rounded-2xl border border-orange-200/60 bg-card px-2 py-2 shadow-xs dark:border-orange-900/40 lg:px-3">
            <p className="px-3 pb-1 pt-2 text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-orange-800/70 dark:text-orange-200/65">
              Account
            </p>
            <div className="divide-y divide-orange-100 dark:divide-orange-950/50">
              {ACCOUNT_ROWS.map((row) => (
                <ProfileRowLink key={row.label} row={row} />
              ))}
            </div>
          </section>
        </div>
      </div>

      <Separator className="my-6 bg-orange-200/70 dark:bg-orange-900/50 lg:my-8" />

      {/* Recent activity teaser */}
      <section>
        <div className="flex items-end justify-between gap-2 px-0.5">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-orange-950 dark:text-orange-50">Recent activity</h2>
            <p className="mt-0.5 text-xs font-medium text-orange-800/65 dark:text-orange-200/65">Sample orders — sign in for your history</p>
          </div>
          <Link
            href="/orders"
            className="shrink-0 text-xs font-bold text-primary underline-offset-4 hover:underline"
          >
            See all
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {[
            { id: "1", title: "London Central", sub: "Delivery · 3 items", amt: "£24.99" },
            { id: "2", title: "London Central", sub: "Pre order · 2 items", amt: "£18.99" },
            { id: "3", title: "London Central", sub: "Dine in · 4 items", amt: "£42.00" },
          ].map((card) => (
            <div
              key={card.id}
              className={cn(
                "min-h-0 rounded-2xl border border-orange-100 bg-card p-3.5 shadow-sm sm:p-4",
                "ring-1 ring-orange-950/5",
              )}
            >
              <p className="text-[0.65rem] font-bold uppercase tracking-wide text-orange-800/60 dark:text-orange-200/55">Order</p>
              <p className="mt-1 line-clamp-1 text-sm font-bold text-orange-950 dark:text-orange-50">{card.title}</p>
              <p className="mt-0.5 line-clamp-2 text-[0.6875rem] font-medium text-orange-800/65 dark:text-orange-200/65">{card.sub}</p>
              <p className="mt-2 text-sm font-extrabold text-primary">{card.amt}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
