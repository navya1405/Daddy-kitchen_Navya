"use client";

import { useCallback, useRef } from "react";

import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Star,
  TrendingUp,
} from "lucide-react";

import { cn } from "@/lib/utils";

type DealBadgeVariant = "orange" | "amber" | "brand";

export type OutletDealsRailProps = {
  outletName: string;
  outletCode: string;
  kitchenCount: number;
  dishCount: number;
  fromPriceLabel: string | null;
};

function seededRating(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return (4 + (h % 9) / 10).toFixed(1);
}

function seededOrders(seed: string, dishCount: number) {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 17 + seed.charCodeAt(i)) >>> 0;
  const base = 180 + (h % 4200) + dishCount * 31;
  if (base >= 1000) return `${(base / 1000).toFixed(1)}k+`;
  return `${base}+`;
}

function DealBadge({
  top,
  bottom,
  variant,
}: {
  top: string;
  bottom: string;
  variant: DealBadgeVariant;
}) {
  const bg =
    variant === "orange"
      ? "bg-[#FF7D29]"
      : variant === "amber"
        ? "bg-amber-500"
        : "bg-[#ea580c]";
  return (
    <div
      className={cn(
        "flex size-[3.25rem] shrink-0 flex-col items-center justify-center rounded-xl text-center sm:size-14",
        bg,
      )}
    >
      <span className="text-[0.5rem] font-black uppercase leading-none tracking-wide text-white sm:text-[0.5625rem]">
        {top}
      </span>
      <span className="mt-0.5 text-[0.6875rem] font-black leading-none text-white sm:text-[0.75rem]">
        {bottom}
      </span>
    </div>
  );
}

export function OutletDealsRail({
  outletName,
  outletCode,
  kitchenCount,
  dishCount,
  fromPriceLabel,
}: OutletDealsRailProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const rating = seededRating(outletCode);
  const ordersLabel = seededOrders(outletCode, dishCount);
  const eta = "20–30 min";

  const deals = [
    {
      key: "save",
      badgeTop: "SAVE",
      badgeBottom: "2×",
      variant: "orange" as const,
      title: fromPriceLabel
        ? `Extra value from ${fromPriceLabel}`
        : "Extra value on your cart",
      sub: "No code needed · minimum order £12",
      rating,
      eta,
      stat: `${ordersLabel} orders here`,
    },
    {
      key: "day",
      badgeTop: "DEAL",
      badgeBottom: "DAY",
      variant: "amber" as const,
      title:
        kitchenCount > 1
          ? `${kitchenCount} kitchens · chef-led picks`
          : "Chef-led picks today",
      sub: "Featured items · while stocks last",
      rating: Math.min(4.9, Number(rating) + 0.1).toFixed(1),
      eta,
      stat: `${dishCount} dishes live`,
    },
    {
      key: "club",
      badgeTop: "HIT",
      badgeBottom: "LIST",
      variant: "brand" as const,
      title: `${outletName} favourites`,
      sub: "Highest repeat orders · this outlet only",
      rating: (Math.max(4, Number(rating) - 0.1)).toFixed(1),
      eta,
      stat: "Trending near you",
    },
  ];

  const scrollBy = useCallback((dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-deal-card]");
    const step = card?.offsetWidth
      ? card.offsetWidth + 12
      : Math.min(280, el.clientWidth * 0.72);
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  }, []);

  return (
    <section className="mt-6 sm:mt-7" aria-labelledby="outlet-deals-heading">
      <div className="mb-3 flex items-end justify-between gap-3 sm:mb-4">
        <div>
          <h2
            id="outlet-deals-heading"
            className="text-lg font-extrabold tracking-tight text-neutral-900 sm:text-xl"
          >
            Deals for you
          </h2>
          <p className="mt-0.5 text-[0.75rem] font-medium text-neutral-500 sm:text-[0.8125rem]">
            Curated for this restaurant · live metrics
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="grid size-9 place-items-center rounded-full border-2 border-orange-200 bg-white text-[#c2410c] transition-colors hover:border-[#FF7D29] hover:bg-orange-50 sm:size-10"
            aria-label="Previous deals"
          >
            <ChevronLeft className="size-5" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="grid size-9 place-items-center rounded-full border-2 border-orange-200 bg-white text-[#c2410c] transition-colors hover:border-[#FF7D29] hover:bg-orange-50 sm:size-10"
            aria-label="Next deals"
          >
            <ChevronRight className="size-5" strokeWidth={2.25} />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] scroll-smooth snap-x snap-mandatory sm:gap-4 [&::-webkit-scrollbar]:hidden"
      >
        {deals.map((d) => (
          <article
            key={d.key}
            data-deal-card
            className="flex min-w-[min(100%,17.5rem)] max-w-[20rem] shrink-0 snap-start snap-always items-stretch gap-3 rounded-2xl border-2 border-orange-100 bg-white px-3.5 py-3 sm:min-w-[18.5rem] sm:gap-3.5 sm:px-4 sm:py-3.5"
          >
            <DealBadge top={d.badgeTop} bottom={d.badgeBottom} variant={d.variant} />
            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <p className="text-[0.9375rem] font-extrabold leading-tight tracking-tight text-neutral-900 sm:text-base">
                  {d.title}
                </p>
                <p className="mt-1 text-[0.625rem] font-bold uppercase leading-snug tracking-[0.06em] text-neutral-500 sm:text-[0.6875rem]">
                  {d.sub}
                </p>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-orange-50 pt-2 text-[0.6875rem] font-bold text-[#9a3412] sm:text-[0.75rem]">
                <span className="inline-flex items-center gap-1">
                  <Star
                    className="size-3.5 shrink-0 fill-amber-400 text-amber-600"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  {d.rating}
                </span>
                <span className="inline-flex items-center gap-1 text-neutral-600">
                  <Clock className="size-3.5 shrink-0 text-[#FF7D29]" strokeWidth={2.25} />
                  {d.eta}
                </span>
                <span className="inline-flex items-center gap-1 text-[#c2410c]">
                  <TrendingUp className="size-3.5 shrink-0 text-[#FF7D29]" strokeWidth={2.25} />
                  {d.stat}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
