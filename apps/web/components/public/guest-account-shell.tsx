"use client";

import Link from "next/link";
import {
  BadgePercent,
  ChevronRight,
  Gift,
  Headphones,
  HelpCircle,
  LogIn,
  MapPin,
  UserPlus,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { FEEDBACK_MAILTO, SUPPORT_MAILTO } from "@/lib/support-contact";

type GuestAccountShellProps = {
  market: string;
};

type SupportRow = {
  href: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
};

const SUPPORT_ROWS: SupportRow[] = [
  {
    href: SUPPORT_MAILTO,
    label: "Help",
    description: "Get answers from our support team",
    icon: HelpCircle,
  },
  {
    href: FEEDBACK_MAILTO,
    label: "Feedback",
    description: "Tell us what we can do better",
    icon: Headphones,
  },
];

function SupportRowLink({ row }: { row: SupportRow }) {
  const Icon = row.icon;
  const className =
    "group flex min-h-[3.5rem] items-center gap-3.5 rounded-2xl px-3 py-2.5 transition-colors hover:bg-primary-50 active:bg-primary-100";
  const content = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-100 text-primary-600 ring-1 ring-primary-200">
        <Icon className="size-[1.15rem]" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[0.9375rem] font-semibold leading-tight text-stone-900">
          {row.label}
        </span>
        <span className="mt-0.5 block text-xs text-stone-500">
          {row.description}
        </span>
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-600"
        strokeWidth={2.25}
      />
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
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      {/* Hero / sign-in prompt */}
      <section className="relative overflow-hidden rounded-3xl border border-primary-200 bg-gradient-to-b from-primary-50 to-card shadow-sm">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-[22rem] rounded-full bg-primary-300/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-12 size-[18rem] rounded-full bg-primary-400/15 blur-3xl"
        />
        <div className="relative z-10 flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
          <div className="flex flex-1 items-start gap-4 sm:gap-5">
            <div className="relative shrink-0">
              <div className="flex size-[4.25rem] items-center justify-center rounded-full bg-card text-primary-600 ring-1 ring-primary-200 shadow-sm sm:size-[4.5rem]">
                <UserRound className="size-9" strokeWidth={1.5} />
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2 pt-0.5">
              <p className="text-[0.8125rem] font-medium uppercase tracking-wider text-primary-700">
                Account
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-stone-900 md:text-[1.75rem]">
                Welcome, guest
              </h1>
              <p className="max-w-[42ch] text-sm leading-relaxed text-stone-600">
                Sign in to save addresses, track orders and unlock member-only
                perks.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-card px-3 py-1.5 text-xs font-medium text-stone-800 shadow-xs">
                  <MapPin
                    className="size-3.5 text-primary-600"
                    strokeWidth={2}
                  />
                  {market}
                </span>
              </div>
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-2.5 sm:max-w-[14rem] sm:self-stretch sm:justify-center">
            <Button
              asChild
              className="h-10 w-full rounded-full font-semibold shadow-none"
            >
              <Link href="/login">
                <LogIn className="size-4" />
                Sign in
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-10 w-full rounded-full border-primary-300 bg-card font-medium text-stone-900 hover:bg-primary-50"
            >
              <Link href="/signup">
                <UserPlus className="size-4" />
                Create account
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Daddy's Plus highlight */}
      <Link
        href="/login"
        className="group block overflow-hidden rounded-2xl border border-primary-200 bg-gradient-to-r from-primary-100 via-primary-50 to-primary-100 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md lg:p-5"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 text-white shadow-md">
            <Gift className="size-5" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-extrabold text-stone-900">
                Daddy&apos;s Plus
              </p>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-primary-500/20 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-primary-800">
                <BadgePercent className="size-3" strokeWidth={2.5} />
                Extra off
              </span>
            </div>
            <p className="mt-1 text-xs font-medium leading-relaxed text-stone-700">
              Member perks after sign-in.
            </p>
          </div>
          <ChevronRight className="mt-1 size-4 shrink-0 text-stone-500 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-700" />
        </div>
      </Link>

      {/* Support */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Support
        </h2>
        <div className="rounded-2xl border border-primary-200 bg-card p-2 shadow-xs">
          <div className="divide-y divide-primary-100">
            {SUPPORT_ROWS.map((row) => (
              <SupportRowLink key={row.label} row={row} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
