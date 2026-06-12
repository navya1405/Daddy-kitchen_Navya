"use client";

import { useCallback, useMemo, useRef } from "react";

import {
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";

import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type DealBadgeVariant = "primary" | "amber" | "accent";

export type OutletDealsRailProps = {
  outletName: string;
  outletCode: string;
  kitchenCount: number;
  dishCount: number;
  fromPriceLabel: string | null;
  currency: string;
  locale: string;
  /** Minimum basket size for the SAVE 2× deal, in minor units. */
  minimumOrderMinor?: number;
};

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
    variant === "primary"
      ? "bg-primary"
      : variant === "amber"
        ? "bg-amber-500"
        : "bg-primary-600";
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
  currency,
  locale,
  minimumOrderMinor = 1200,
}: OutletDealsRailProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const minimumLabel = useMemo(
    () => formatMoney(minimumOrderMinor, currency, locale),
    [minimumOrderMinor, currency, locale],
  );

  const deals = [
    {
      key: "save",
      badgeTop: "SAVE",
      badgeBottom: "2×",
      variant: "primary" as const,
      title: fromPriceLabel
        ? `Extra value from ${fromPriceLabel}`
        : "Extra value on your cart",
      sub: `No code needed · minimum order ${minimumLabel}`,
      stats: [`${dishCount} dishes live`, `${kitchenCount} kitchens`],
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
      stats: [
        fromPriceLabel ? `From ${fromPriceLabel}` : "Fresh menu drops",
        `${dishCount} dishes live`,
      ],
    },
    {
      key: "club",
      badgeTop: "HIT",
      badgeBottom: "LIST",
      variant: "accent" as const,
      title: `${outletName} favourites`,
      sub: "Highest repeat orders · this outlet only",
      stats: ["Top repeat picks", `${kitchenCount} kitchens`],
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
            className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl"
          >
            Deals for you
          </h2>
          <p className="mt-0.5 text-[0.75rem] font-medium text-muted-foreground sm:text-[0.8125rem]">
            Curated for this restaurant
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="grid size-9 place-items-center rounded-full border-2 border-primary-200 bg-card text-primary-700 transition-colors hover:border-primary hover:bg-surface-warm sm:size-10"
            aria-label="Previous deals"
          >
            <ChevronLeft className="size-5" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="grid size-9 place-items-center rounded-full border-2 border-primary-200 bg-card text-primary-700 transition-colors hover:border-primary hover:bg-surface-warm sm:size-10"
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
            className="flex min-w-[min(100%,17.5rem)] max-w-[20rem] shrink-0 snap-start snap-always items-stretch gap-3 rounded-2xl border-2 border-primary-100 bg-card px-3.5 py-3 sm:min-w-[18.5rem] sm:gap-3.5 sm:px-4 sm:py-3.5"
          >
            <DealBadge
              top={d.badgeTop}
              bottom={d.badgeBottom}
              variant={d.variant}
            />
            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <p className="text-[0.9375rem] font-extrabold leading-tight tracking-tight text-foreground sm:text-base">
                  {d.title}
                </p>
                <p className="mt-1 text-[0.625rem] font-bold uppercase leading-snug tracking-[0.06em] text-muted-foreground sm:text-[0.6875rem]">
                  {d.sub}
                </p>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-primary-50 pt-2 text-[0.6875rem] font-bold sm:text-[0.75rem]">
                <span className="inline-flex items-center gap-1 text-primary-700">
                  <TrendingUp
                    className="size-3.5 shrink-0 text-primary"
                    strokeWidth={2.25}
                  />
                  {d.stats[0]}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <UtensilsCrossed
                    className="size-3.5 shrink-0 text-primary"
                    strokeWidth={2.25}
                  />
                  {d.stats[1]}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
