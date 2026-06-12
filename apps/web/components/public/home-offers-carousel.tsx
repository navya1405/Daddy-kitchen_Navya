"use client";

import Link from "next/link";
import { useId, useRef } from "react";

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
        <linearGradient
          id={gradId}
          x1="6"
          y1="4"
          x2="16"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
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
      <div className="relative h-[9.25rem] overflow-hidden rounded-2xl bg-gradient-to-br from-stone-950 via-primary-900 to-primary-800 ring-1 ring-primary-700/65 sm:h-[10.25rem] md:h-[11.125rem]">
        <div className="relative grid h-full grid-cols-[minmax(0,44%)_1fr] sm:grid-cols-[minmax(0,42%)_1fr]">
          <div className="flex flex-col justify-center pl-[1.125rem] pr-2 pb-5 pt-4 sm:pl-5 sm:pb-6 sm:pt-5">
            <div className="flex items-center gap-1.5">
              <LanternIcon className="h-[1.125rem] w-[0.7rem] shrink-0" />
              <p
                className="text-[0.8125rem] font-semibold leading-none tracking-[0.04em] text-amber-100 sm:text-[0.875rem]"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                {offer.tagline}
              </p>
              <LanternIcon className="h-[1.125rem] w-[0.7rem] shrink-0 scale-x-[-1]" />
            </div>
            <h3 className="mt-2.5 max-w-[11.5rem] text-[0.9375rem] font-extrabold leading-[1.12] tracking-[-0.02em] text-amber-50 sm:mt-3 sm:max-w-[13rem] sm:text-[1.0625rem] md:text-[1.125rem]">
              {offer.headline}
            </h3>
            <Link
              href={offer.href}
              className="mt-3 inline-flex h-8 w-fit items-center justify-center rounded-full bg-amber-500 px-4 text-[0.6875rem] font-bold uppercase tracking-[0.06em] text-stone-950 shadow-[0_8px_18px_rgba(251,191,36,0.36)] ring-1 ring-amber-200/40 transition hover:brightness-105 sm:mt-3.5 sm:h-9 sm:px-[1.125rem] sm:text-[0.71875rem]"
            >
              Order Now
            </Link>
          </div>
        </div>

        <BrandStamp
          brandName={offer.brandName}
          className="absolute right-[0.875rem] top-[0.875rem] border-amber-400/55 bg-amber-100 ring-amber-300/55 sm:right-4 sm:top-4"
          primaryClassName="text-amber-900"
          accentClassName="text-primary-700"
        />
      </div>

      <BrandPill
        offer={offer}
        className="from-primary-900 to-primary-800 ring-primary-200/50"
      />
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
            ? "bg-gradient-to-br from-rose-950 via-rose-900 to-red-800 ring-rose-600/55"
            : "bg-gradient-to-br from-indigo-950 via-violet-900 to-purple-800 ring-violet-600/55"
        }`}
      >
        <div className="relative grid h-full grid-cols-[minmax(0,46%)_1fr] sm:grid-cols-[minmax(0,44%)_1fr]">
          <div className="flex flex-col items-start justify-center gap-0 pl-[1.125rem] pr-2 pb-6 pt-4 sm:pl-5 sm:pt-5">
            <div className="inline-flex flex-col overflow-hidden rounded-sm ring-2 ring-amber-300/45">
              <span className="bg-gradient-to-b from-stone-900 to-black px-2 py-[0.3125rem] text-[0.625rem] font-black uppercase leading-none tracking-[0.02em] text-amber-100 sm:px-2.5 sm:py-1 sm:text-[0.6875rem]">
                {offer.tagline}
              </span>
              <span className="bg-gradient-to-b from-primary-500 to-primary-700 px-2 py-[0.1875rem] text-[1.625rem] font-black uppercase leading-[0.92] tracking-[-0.04em] text-white sm:px-2.5 sm:text-[1.875rem] md:text-[2rem]">
                Free
              </span>
            </div>
            <div className="mt-1.5">
              <span className="inline-block bg-amber-200 px-2 py-[0.3125rem] text-[0.5625rem] font-black uppercase leading-none tracking-[0.08em] text-stone-900 ring-1 ring-amber-100/80 sm:px-2.5 sm:text-[0.59375rem]">
                {offer.headline}
              </span>
            </div>
          </div>
        </div>

        <BrandStamp
          brandName={offer.brandName}
          className={
            variantIsRed
              ? "absolute right-3 top-3 border-rose-200/80 bg-rose-50 ring-rose-200/80 sm:right-3.5 sm:top-3.5"
              : "absolute right-3 top-3 border-violet-300/80 bg-amber-100 ring-violet-300/80 sm:right-3.5 sm:top-3.5"
          }
          primaryClassName={variantIsRed ? "text-rose-800" : "text-violet-950"}
          accentClassName={variantIsRed ? "text-rose-700" : "text-violet-900"}
        />
      </div>

      <BrandPill
        offer={offer}
        className={
          variantIsRed
            ? "from-rose-800 to-red-700 text-rose-50 ring-rose-200/65"
            : "from-violet-800 to-purple-700 text-violet-50 ring-violet-200/65"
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
      className={`absolute -bottom-[0.55rem] left-4 z-10 rounded-full bg-gradient-to-r px-3.5 py-1 text-[0.625rem] font-semibold tracking-wide text-white ring-1 sm:left-5 sm:px-4 sm:text-[0.65625rem] ${className}`}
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

export type HomeOffersCarouselProps = {
  offers: HomeOffer[];
};

export function HomeOffersCarousel({ offers }: HomeOffersCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (offers.length === 0) {
    return null;
  }

  return (
    <section className="mt-8 sm:mt-9" aria-labelledby="home-offers-heading">
      <div className="mb-4 flex flex-col gap-1.5 sm:mb-5">
        <h2
          id="home-offers-heading"
          className="bg-gradient-to-r from-stone-900 via-primary-900 to-stone-700 bg-clip-text text-[1.125rem] font-extrabold leading-tight tracking-[-0.03em] text-transparent sm:text-[1.25rem]"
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
      </div>
    </section>
  );
}
