import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Anton, Fraunces, Unbounded } from "next/font/google";

import type { ClubOfferDto } from "@repo/shared";

import { ClubCopyCodeButton } from "@/components/public/club-copy-code-button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type DaddyClubPageProps = {
  offers: ClubOfferDto[];
  isSignedIn: boolean;
  currency: string;
  locale: string;
};

/** Rotating card surfaces so a list of offers stays visually varied. */
const CARD_SURFACES = [
  {
    surface:
      "bg-gradient-to-br from-primary-50 via-primary-100/70 to-primary-200/60 border-primary-200",
    tagTone: "bg-primary text-primary-foreground",
  },
  {
    surface:
      "bg-gradient-to-br from-sky-50 via-indigo-50 to-indigo-100/60 border-indigo-200",
    tagTone: "bg-indigo-700 text-white",
  },
  {
    surface:
      "bg-gradient-to-br from-amber-50 via-amber-100/70 to-amber-200/60 border-amber-200",
    tagTone: "bg-amber-400 text-amber-950",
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

function formatDiscount(
  offer: ClubOfferDto,
  currency: string,
  locale: string,
): string {
  switch (offer.discountType) {
    case "fixed_amount":
      return offer.amountMinor != null
        ? `${formatMoney(offer.amountMinor, currency, locale)} off`
        : "Special offer";
    case "percentage":
      return offer.percentageBasisPoints != null
        ? `${offer.percentageBasisPoints / 100}% off`
        : "Special offer";
    case "free_delivery":
      return "Free delivery";
    default:
      return "Special offer";
  }
}

function formatExpiry(validTo: string | null, locale: string): string | null {
  if (!validTo) return null;
  const date = new Date(validTo);
  if (Number.isNaN(date.getTime())) return null;
  return `Expires ${new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
  }).format(date)}`;
}

export function DaddyClubPage({
  offers,
  isSignedIn,
  currency,
  locale,
}: DaddyClubPageProps) {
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
              {/*<p
                className={cn(
                  pageEyebrow.className,
                  "text-[0.82rem] font-semibold italic leading-none tracking-[0.04em] text-amber-200/80 sm:text-[0.9rem]",
                )}
              >
                Copy &amp; paste at checkout
              </p>*/}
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
              {isSignedIn
                ? "Tap a code to copy, then paste it at checkout"
                : "Sign in to unlock member offers — browsing is free"}
            </div>
          </header>
        </div>
      </section>

      {!isSignedIn ? (
        <div className="mt-4 rounded-3xl border border-primary-200 bg-primary-50/60 p-10 text-center">
          <p className="text-lg font-extrabold text-primary-950">
            Sign in to unlock member offers
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-primary-950/70">
            Daddy&rsquo;s Club perks are exclusive to members. Sign in or create
            an account to see offers tailored to you.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-700"
            >
              Sign in
              <ChevronRight className="size-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center rounded-full border border-primary-300 bg-white px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary-50"
            >
              Create account
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5 flex items-baseline justify-between">
            <h2 className="text-base font-extrabold text-foreground">
              Active offers
            </h2>
            <span className="text-xs font-medium text-muted-foreground">
              {offers.length} {offers.length === 1 ? "perk" : "perks"}
            </span>
          </div>

          {offers.length === 0 ? (
            <div className="mt-3 rounded-3xl border border-dashed border-primary-200 bg-primary-50/40 p-10 text-center">
              <p className="text-base font-extrabold text-primary-950">
                No offers available right now
              </p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-primary-950/70">
                Check back soon — fresh member perks land here regularly.
              </p>
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {offers.map((offer, index) => {
                const palette =
                  CARD_SURFACES[index % CARD_SURFACES.length] ??
                  CARD_SURFACES[0];
                const expiry = formatExpiry(offer.validTo, locale);
                const minOrder =
                  offer.minimumOrderMinor != null && offer.minimumOrderMinor > 0
                    ? `Min ${formatMoney(offer.minimumOrderMinor, currency, locale)}`
                    : null;

                return (
                  <li
                    key={offer.id}
                    className={cn(
                      "group relative overflow-hidden rounded-3xl border p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-5",
                      palette.surface,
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
                            palette.tagTone,
                          )}
                        >
                          {offer.clubTag ?? "Members only"}
                        </span>
                        {expiry ? (
                          <span className="inline-flex items-center rounded-full bg-white/70 px-2.5 py-1 text-[0.66rem] font-semibold text-primary-950">
                            {expiry}
                          </span>
                        ) : null}
                      </div>

                      <div>
                        <h3 className="text-base font-extrabold text-primary-950 sm:text-lg">
                          {offer.name}
                        </h3>
                        {offer.description ? (
                          <p className="mt-1 text-sm text-primary-950/70">
                            {offer.description}
                          </p>
                        ) : null}
                        <p className="mt-2 text-sm font-bold text-primary-950">
                          {formatDiscount(offer, currency, locale)}
                          {minOrder ? (
                            <span className="font-medium text-primary-950/60">
                              {" "}
                              · {minOrder}
                            </span>
                          ) : null}
                        </p>
                      </div>

                      <div className="flex items-center justify-between border-t border-black/5 pt-3">
                        <span className="text-xs font-medium text-primary-950/60">
                          Terms apply
                        </span>
                        <ClubCopyCodeButton code={offer.code} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
