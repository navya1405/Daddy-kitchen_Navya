"use client";

import Link from "next/link";
import { useCallback, useId, useRef } from "react";

import { ChevronRight } from "lucide-react";

import type { HomeOffer, HomeOfferVariant } from "@/lib/mocks/offers";

function LanternIcon({ className }: { className?: string }) {
  const gradId = `lantern-g-${useId().replace(/:/g, "")}`;
  return (
    <svg
      className={className}
      viewBox="0 0 20 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="4" x2="16" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="rgb(254 240 138)" />
          <stop offset="0.45" stopColor="rgb(250 204 21)" />
          <stop offset="1" stopColor="rgb(217 119 6)" />
        </linearGradient>
      </defs>
      <path
        d="M10 0v4M6 4h8M7 6h6a2 2 0 012 2v10a4 4 0 01-4 4 4 4 0 01-4-4V8a2 2 0 012-2z"
        stroke={`url(#${gradId})`}
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M8 18h4M9 22h2"
        stroke="rgb(246 229 168)"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

function RamadanOfferCard({ offer }: { offer: HomeOffer }) {
  return (
    <article
      data-offer-card
      className="group relative flex-none snap-start snap-always"
      style={{ width: "min(88vw, 28.75rem)" }}
    >
      <div className="relative h-[9.25rem] overflow-hidden rounded-2xl bg-gradient-to-br from-amber-100 via-amber-300 to-amber-500 shadow-[0_12px_32px_-8px_rgba(217,119,6,0.42),0_0_0_1px_rgba(180,83,9,0.28)_inset] ring-1 ring-amber-400/70 sm:h-[10.25rem] md:h-[11.125rem]">
        <div className="relative grid h-full grid-cols-[minmax(0,44%)_1fr] sm:grid-cols-[minmax(0,42%)_1fr]">
          <div className="flex flex-col justify-center pl-[1.125rem] pr-2 pb-5 pt-4 sm:pl-5 sm:pb-6 sm:pt-5">
            <div className="flex items-center gap-1.5">
              <LanternIcon className="h-[1.125rem] w-[0.7rem] shrink-0 drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]" />
              <p
                className="text-[0.8125rem] font-semibold leading-none tracking-[0.04em] text-amber-900 sm:text-[0.875rem]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                {offer.tagline}
              </p>
              <LanternIcon className="h-[1.125rem] w-[0.7rem] shrink-0 scale-x-[-1] drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]" />
            </div>
            <h3 className="mt-2.5 max-w-[11.5rem] text-[0.9375rem] font-extrabold leading-[1.12] tracking-[-0.02em] text-amber-950 sm:mt-3 sm:max-w-[13rem] sm:text-[1.0625rem] md:text-[1.125rem]">
              {offer.headline}
            </h3>
            <Link
              href={offer.href}
              className="mt-3 inline-flex h-8 w-fit items-center justify-center rounded-full bg-primary px-4 text-[0.6875rem] font-bold uppercase tracking-[0.06em] text-primary-foreground shadow-[0_6px_18px_rgba(247,158,120,0.45)] ring-1 ring-amber-950/15 transition hover:brightness-105 sm:mt-3.5 sm:h-9 sm:px-[1.125rem] sm:text-[0.71875rem]"
            >
              Order Now
            </Link>
          </div>
        </div>

        <BrandStamp
          brandName={offer.brandName}
          className="absolute right-[0.875rem] top-[0.875rem] border-amber-600/50 bg-amber-200 ring-amber-500/40 sm:right-4 sm:top-4"
          primaryClassName="text-amber-800"
          accentClassName="text-primary"
        />
      </div>

      <BrandPill offer={offer} className="from-amber-700 to-orange-600 ring-white/50" />
    </article>
  );
}

function BogoOfferCard({ offer }: { offer: HomeOffer }) {
  const variantIsRed = offer.variant === "bogo-red";

  return (
    <article
      data-offer-card
      className="group relative flex-none snap-start snap-always"
      style={{ width: "min(88vw, 28.75rem)" }}
    >
      <div
        className={`relative h-[9.25rem] overflow-hidden rounded-2xl ring-1 sm:h-[10.25rem] md:h-[11.125rem] ${
          variantIsRed
            ? "bg-gradient-to-br from-rose-200 via-rose-500 to-red-600 shadow-[0_14px_36px_-10px_rgba(251,44,54,0.55)] ring-rose-300/55"
            : "bg-gradient-to-br from-violet-200 via-violet-500 to-violet-700 shadow-[0_14px_36px_-10px_rgba(139,92,246,0.5)] ring-violet-300/55"
        }`}
      >
        <div className="relative grid h-full grid-cols-[minmax(0,46%)_1fr] sm:grid-cols-[minmax(0,44%)_1fr]">
          <div className="flex flex-col items-start justify-center gap-0 pl-[1.125rem] pr-2 pb-6 pt-4 sm:pl-5 sm:pt-5">
            <div className="inline-flex flex-col overflow-hidden rounded-sm shadow-[0_8px_22px_rgba(15,23,42,0.28)] ring-2 ring-sky-300/55">
              <span className="bg-gradient-to-b from-indigo-800 to-indigo-900 px-2 py-[0.3125rem] text-[0.625rem] font-black uppercase leading-none tracking-[0.02em] text-white sm:px-2.5 sm:py-1 sm:text-[0.6875rem]">
                {offer.tagline}
              </span>
              <span className="bg-gradient-to-b from-indigo-600 to-indigo-700 px-2 py-[0.1875rem] text-[1.625rem] font-black uppercase leading-[0.92] tracking-[-0.04em] text-white sm:px-2.5 sm:text-[1.875rem] md:text-[2rem]">
                Free
              </span>
            </div>
            <div className="mt-1.5 shadow-[0_6px_16px_rgba(15,23,42,0.2)]">
              <span className="inline-block bg-yellow-300 px-2 py-[0.3125rem] text-[0.5625rem] font-black uppercase leading-none tracking-[0.08em] text-neutral-900 ring-1 ring-amber-200/80 sm:px-2.5 sm:text-[0.59375rem]">
                {offer.headline}
              </span>
            </div>
          </div>
        </div>

        <BrandStamp
          brandName={offer.brandName}
          className={
            variantIsRed
              ? "absolute right-3 top-3 border-rose-300/80 bg-rose-100 ring-rose-300/80 sm:right-3.5 sm:top-3.5"
              : "absolute right-3 top-3 border-violet-400/75 bg-yellow-300 ring-violet-400/75 sm:right-3.5 sm:top-3.5"
          }
          primaryClassName={variantIsRed ? "text-rose-700" : "text-violet-950"}
          accentClassName={variantIsRed ? "text-rose-700" : "text-violet-950"}
        />
      </div>

      <BrandPill
        offer={offer}
        className={
          variantIsRed
            ? "from-rose-600 to-red-600 text-rose-50 ring-rose-200/70"
            : "from-violet-600 to-fuchsia-600 text-violet-50 ring-violet-200/70"
        }
      />
    </article>
  );
}

function BrandStamp({
  brandName,
  className,
  primaryClassName,
  accentClassName,
}: {
  brandName: string;
  className: string;
  primaryClassName: string;
  accentClassName: string;
}) {
  const [first, ...rest] = brandName.split(" ");
  const second = rest.join(" ") || first;
  return (
    <div
      className={`flex size-[3.25rem] flex-col items-center justify-center rounded-full border-[2.5px] text-center shadow-md ring-1 sm:size-[3.5rem] ${className}`}
      aria-hidden
    >
      <span
        className={`text-[0.3125rem] font-extrabold uppercase leading-[1.05] tracking-[0.14em] sm:text-[0.34375rem] ${primaryClassName}`}
      >
        {first}
      </span>
      <span
        className={`mt-0.5 text-[0.4375rem] font-black uppercase leading-none tracking-[0.06em] sm:text-[0.46875rem] ${accentClassName}`}
      >
        {second}
      </span>
    </div>
  );
}

function BrandPill({
  offer,
  className,
}: {
  offer: HomeOffer;
  className: string;
}) {
  return (
    <div
      className={`absolute -bottom-[0.55rem] left-4 z-10 rounded-full bg-gradient-to-r px-3.5 py-1 text-[0.625rem] font-semibold tracking-wide text-white shadow-md ring-1 sm:left-5 sm:px-4 sm:text-[0.65625rem] ${className}`}
    >
      from {offer.brandName}
    </div>
  );
}

function OfferCard({ offer }: { offer: HomeOffer }) {
  if (offer.variant === "ramadan") {
    return <RamadanOfferCard offer={offer} />;
  }
  return <BogoOfferCard offer={offer} />;
}

const VARIANT_LABEL: Record<HomeOfferVariant, string> = {
  ramadan: "Ramadan",
  "bogo-red": "BOGO red",
  "bogo-purple": "BOGO purple",
};

export type HomeOffersCarouselProps = {
  offers: HomeOffer[];
};

export function HomeOffersCarousel({ offers }: HomeOffersCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollNext = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-offer-card]");
    const step = card?.offsetWidth
      ? card.offsetWidth + 16
      : Math.min(el.clientWidth * 0.88, 460 + 16);
    el.scrollBy({ left: step, behavior: "smooth" });
  }, []);

  if (offers.length === 0) {
    return null;
  }

  return (
    <section className="mt-8 sm:mt-9" aria-labelledby="home-offers-heading">
      <div className="mb-4 flex flex-col gap-1.5 sm:mb-5">
        <h2
          id="home-offers-heading"
          className="bg-gradient-to-r from-orange-600 via-primary to-amber-500 bg-clip-text text-[1.125rem] font-extrabold leading-tight tracking-[-0.03em] text-transparent sm:text-[1.25rem]"
        >
          Offers for you
        </h2>
        <p className="max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground sm:text-[0.84375rem]">
          Limited-time promos from partner kitchens — scroll to explore.
        </p>
      </div>

      <div className="relative">
        <div
          ref={scrollerRef}
          className="flex gap-4 overflow-x-auto overflow-y-visible pb-10 [-ms-overflow-style:none] [scrollbar-width:none] scroll-smooth snap-x snap-mandatory [&::-webkit-scrollbar]:hidden"
        >
          {offers.map((offer) => (
            <OfferCard key={offer.key} offer={offer} />
          ))}
        </div>

        {offers.length > 1 ? (
          <button
            type="button"
            onClick={scrollNext}
            className="absolute right-0 top-[calc(50%-1.25rem)] z-20 grid size-11 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-blue-600 text-sky-50 shadow-lg ring-2 ring-sky-200/80 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:size-12"
            aria-label={`Scroll offers (${offers.length} total: ${offers
              .map((o) => VARIANT_LABEL[o.variant])
              .join(", ")})`}
          >
            <ChevronRight className="size-5 sm:size-[1.35rem]" strokeWidth={2.75} aria-hidden />
          </button>
        ) : null}
      </div>
    </section>
  );
}
