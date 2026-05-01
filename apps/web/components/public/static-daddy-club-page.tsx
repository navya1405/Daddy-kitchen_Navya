import { ChevronRight } from "lucide-react";
import { Anton, Fraunces, Unbounded } from "next/font/google";

import { cn } from "@/lib/utils";

const STATIC_PERKS = [
  {
    id: "perk-1",
    tag: "Food offer",
    tagTone: "bg-primary text-primary-foreground",
    badge: "Expires 27 Apr",
    badgeTone: "bg-white/70 text-primary-950",
    title: "20% off your next Bowls Kitchen order",
    subtitle: "Valid on any bowl. One use per customer.",
    surface:
      "bg-gradient-to-br from-primary-50 via-primary-100/70 to-primary-200/60 border-primary-200",
  },
  {
    id: "perk-2",
    tag: "Partner deal",
    tagTone: "bg-indigo-700 text-white",
    badge: "Claimed",
    badgeTone: "bg-emerald-500 text-white",
    title: "10% off your first order with Pasta Guys",
    subtitle: "Complimentary delivery for first-time customers.",
    surface:
      "bg-gradient-to-br from-sky-50 via-indigo-50 to-indigo-100/60 border-indigo-200",
  },
  {
    id: "perk-3",
    tag: "Members only",
    tagTone: "bg-amber-400 text-amber-950",
    badge: "New",
    badgeTone: "bg-white/70 text-amber-950",
    title: "Free drink with any weekday lunch",
    subtitle: "Mon–Fri, 12pm–3pm. Selected outlets.",
    surface:
      "bg-gradient-to-br from-amber-50 via-amber-100/70 to-amber-200/60 border-amber-200",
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

export function StaticDaddyClubPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <section className="relative overflow-hidden rounded-[1.75rem] border border-primary-950/30 bg-gradient-to-br from-neutral-900 via-stone-900 to-neutral-950 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.55)] ring-1 ring-primary-950/40">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(234,88,12,0.28),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(120,53,15,0.35),transparent_50%)]"
        />

        <div className="relative z-10 p-5 sm:p-6 md:p-7">
          <header className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  pageChip.className,
                  "inline-flex items-center rounded-full bg-amber-400 px-3 py-1 text-[0.64rem] uppercase tracking-[0.16em] text-amber-950",
                )}
              >
                Members area
              </span>
              <p
                className={cn(
                  pageEyebrow.className,
                  "text-[0.82rem] font-semibold italic leading-none tracking-[0.04em] text-amber-200/80 sm:text-[0.9rem]",
                )}
              >
                Static demo
              </p>
            </div>

            <h1
              className={cn(
                pageHeadline.className,
                "text-[1.75rem] font-extrabold leading-[0.95] tracking-[0.01em] text-white sm:text-[2.15rem] md:text-[2.5rem]",
              )}
            >
              Daddy&rsquo;s Club
            </h1>

            <p className="max-w-md text-sm text-white/75 sm:text-[0.95rem]">
              Exclusive perks and partner offers curated for you.
            </p>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-primary" />
              Sign in to claim — browsing is free
            </div>
          </header>
        </div>
      </section>

      <div className="mt-4 flex items-center justify-between rounded-2xl border border-primary-200 bg-primary-50/70 px-4 py-3">
        <p className="text-sm font-semibold text-primary-950">
          Sign in to claim perks
        </p>
        <button
          type="button"
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary transition hover:text-primary-700"
        >
          Sign in
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="mt-5 flex items-baseline justify-between">
        <h2 className="text-base font-extrabold text-foreground">
          Active offers
        </h2>
        <span className="text-xs font-medium text-muted-foreground">
          {STATIC_PERKS.length} perks
        </span>
      </div>

      <ul className="mt-3 space-y-3">
        {STATIC_PERKS.map((perk) => (
          <li
            key={perk.id}
            className={cn(
              "group relative overflow-hidden rounded-3xl border p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-5",
              perk.surface,
            )}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-white/40 blur-xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-8 -left-4 size-24 rounded-full bg-white/30 blur-xl"
            />

            <div className="relative z-10 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-wide",
                    perk.tagTone,
                  )}
                >
                  {perk.tag}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-1 text-[0.66rem] font-semibold",
                    perk.badgeTone,
                  )}
                >
                  {perk.badge}
                </span>
              </div>

              <div>
                <h3 className="text-base font-extrabold text-primary-950 sm:text-lg">
                  {perk.title}
                </h3>
                <p className="mt-1 text-sm text-primary-950/70">
                  {perk.subtitle}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-black/5 pt-3">
                <span className="text-xs font-medium text-primary-950/60">
                  Terms apply
                </span>
                <button
                  type="button"
                  aria-label="View perk details"
                  className="inline-flex size-8 items-center justify-center rounded-full border border-black/10 bg-white/70 text-primary-950 transition hover:bg-white"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
