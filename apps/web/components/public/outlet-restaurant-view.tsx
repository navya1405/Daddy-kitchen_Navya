"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";

import {
  ArrowLeft,
  Clock,
  MapPin,
  Search,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";

import { OutletDealsRail } from "@/components/public/outlet-deals-rail";
import { OutletMenuExplorer } from "@/components/public/outlet-menu-explorer";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { OutletMenu } from "@/lib/public-api";

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function countMenuItems(menu: OutletMenu) {
  return menu.kitchens.reduce(
    (acc, k) => acc + k.categories.reduce((a, c) => a + c.menuItems.length, 0),
    0,
  );
}

function lowestPriceLabel(menu: OutletMenu, locale: string) {
  const items = menu.kitchens.flatMap((k) =>
    k.categories.flatMap((c) => c.menuItems),
  );
  if (items.length === 0) return null;
  const min = Math.min(...items.map((i) => i.priceMinor));
  const cur = items[0]!.currency;
  return formatMoney(min, cur, locale);
}

function filterOutletMenuByQuery(menu: OutletMenu, q: string): OutletMenu {
  const t = q.trim().toLowerCase();
  if (!t) return menu;

  const kitchens = menu.kitchens
    .map((kitchen) => ({
      ...kitchen,
      categories: kitchen.categories
        .map((category) => ({
          ...category,
          menuItems: category.menuItems.filter((item) => {
            const hay = [
              item.name,
              item.description ?? "",
              category.name,
              kitchen.name,
            ]
              .join(" ")
              .toLowerCase();
            return hay.includes(t);
          }),
        }))
        .filter((c) => c.menuItems.length > 0),
    }))
    .filter((k) => k.categories.length > 0);

  return { ...menu, kitchens };
}

type OutletRestaurantViewProps = {
  outletMenu: OutletMenu;
  locale: string;
};

export function OutletRestaurantView({
  outletMenu,
  locale,
}: OutletRestaurantViewProps) {
  const [menuSearch, setMenuSearch] = useState("");
  const deferredSearch = useDeferredValue(menuSearch);

  const filteredMenu = useMemo(
    () => filterOutletMenuByQuery(outletMenu, deferredSearch),
    [outletMenu, deferredSearch],
  );

  const { outlet, kitchens } = outletMenu;
  const totalDishes = countMenuItems(outletMenu);
  const fromLabel = lowestPriceLabel(outletMenu, locale);
  const filteredCount = countMenuItems(filteredMenu);

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-6">
        <section
          className="overflow-hidden rounded-2xl border-2 border-[#FF7D29] bg-white sm:rounded-3xl"
          aria-label="Restaurant"
        >
          <div className="relative bg-[#FF7D29] px-5 pb-12 pt-5 sm:px-8 sm:pb-14 sm:pt-7 md:pb-16">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl border-2 border-white/40 bg-white/15 sm:size-12">
                  <UtensilsCrossed
                    className="size-5 text-white sm:size-[1.35rem]"
                    strokeWidth={2.25}
                    aria-hidden
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[0.58rem] font-black uppercase leading-none tracking-[0.28em] text-white/70 sm:text-[0.6rem]">
                    Restaurant
                  </p>
                  <p className="mt-1.5 flex items-center gap-1 text-[0.7rem] font-bold text-white/95 sm:text-[0.75rem]">
                    <Sparkles className="size-3.5 shrink-0 text-white" strokeWidth={2.5} />
                    Full menu live
                  </p>
                </div>
              </div>
              <Link
                href="/search/explore"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-white bg-white text-[#FF7D29] transition-colors hover:bg-neutral-100 sm:size-12"
                aria-label="Back to search"
              >
                <ArrowLeft className="size-5" strokeWidth={2.25} />
              </Link>
            </div>

            <h1 className="mt-8 max-w-[16ch] text-[2rem] font-black leading-[0.95] tracking-[-0.045em] text-white sm:mt-10 sm:max-w-[20ch] sm:text-[2.65rem] md:text-[3.15rem]">
              {outlet.name}
            </h1>
            <p className="mt-4 max-w-lg text-[0.875rem] font-semibold leading-relaxed text-white/88 sm:text-[0.9375rem]">
              Every kitchen on this bill is live below — search to filter dishes, or
              tap a kitchen to jump.
            </p>
          </div>

          <div className="relative z-[1] -mt-7 px-3 pb-5 sm:-mt-9 sm:px-5 sm:pb-6 md:px-6">
            <div className="rounded-2xl border-2 border-neutral-200 bg-white px-4 py-4 sm:rounded-[1.35rem] sm:px-5 sm:py-5 md:px-6 md:py-6">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
                <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-neutral-200 bg-white px-2.5 py-2 sm:rounded-2xl sm:px-3 sm:py-2">
                  <span className="text-[0.55rem] font-black uppercase leading-tight tracking-[0.12em] text-neutral-500 sm:text-[0.6rem]">
                    Area
                  </span>
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-right text-base font-black tabular-nums text-neutral-900 sm:text-lg">
                      {outlet.city}
                    </span>
                    <MapPin
                      className="size-3.5 shrink-0 text-[#FF7D29] sm:size-4"
                      strokeWidth={2.25}
                      aria-hidden
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-neutral-200 bg-white px-2.5 py-2 sm:rounded-2xl sm:px-3 sm:py-2">
                  <span className="text-[0.55rem] font-black uppercase leading-tight tracking-[0.12em] text-neutral-500 sm:text-[0.6rem]">
                    Minutes
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-right text-base font-black tabular-nums text-neutral-900 sm:text-lg">
                      20–30
                    </span>
                    <Clock
                      className="size-3.5 shrink-0 text-[#FF7D29] sm:size-4"
                      strokeWidth={2.25}
                      aria-hidden
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-neutral-200 bg-white px-2.5 py-2 sm:rounded-2xl sm:px-3 sm:py-2">
                  <span className="text-[0.55rem] font-black uppercase leading-tight tracking-[0.12em] text-neutral-500 sm:text-[0.6rem]">
                    Kitchens
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-right text-base font-black tabular-nums text-neutral-900 sm:text-lg">
                      {kitchens.length}
                    </span>
                    <UtensilsCrossed
                      className="size-3.5 shrink-0 text-[#FF7D29] sm:size-4"
                      strokeWidth={2.25}
                      aria-hidden
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-neutral-200 bg-white px-2.5 py-2 sm:rounded-2xl sm:px-3 sm:py-2">
                  <span className="text-[0.55rem] font-black uppercase leading-tight tracking-[0.12em] text-neutral-500 sm:text-[0.6rem]">
                    Dishes
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-right text-base font-black tabular-nums text-neutral-900 sm:text-lg">
                      {totalDishes}
                    </span>
                    <Sparkles
                      className="size-3.5 shrink-0 text-[#FF7D29] sm:size-4"
                      strokeWidth={2.25}
                      aria-hidden
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 sm:mt-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor="outlet-menu-search"
                    className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-neutral-400"
                  >
                    Find a dish
                  </label>
                  <span className="text-[0.65rem] font-bold text-neutral-400">
                    In-menu only
                  </span>
                </div>
                <div className="relative rounded-2xl border-2 border-neutral-200 bg-white p-1 transition-colors focus-within:border-[#FF7D29] sm:rounded-[1.125rem]">
                  <Search
                    className="pointer-events-none absolute left-5 top-1/2 z-[1] size-[1.125rem] -translate-y-1/2 text-[#FF7D29] sm:left-6 sm:size-5"
                    strokeWidth={2.25}
                    aria-hidden
                  />
                  <Input
                    id="outlet-menu-search"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Try “bowl”, “curry”, or a kitchen name…"
                    className="h-12 w-full rounded-[0.875rem] border-0 bg-white pl-12 pr-4 text-[0.9375rem] font-semibold text-neutral-900 placeholder:font-medium placeholder:text-neutral-400 focus-visible:ring-0 sm:h-[3.25rem] sm:rounded-xl sm:pl-14 sm:text-[1rem]"
                    autoComplete="off"
                  />
                </div>
              </div>

              {kitchens.length > 1 ? (
                <nav
                  className="mt-4 border-t border-neutral-200 pt-4 sm:mt-5 sm:pt-5"
                  aria-label="Jump to kitchen"
                >
                  <p className="mb-2 text-[0.65rem] font-black uppercase tracking-[0.2em] text-neutral-400">
                    Kitchens
                  </p>
                  <div className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-2.5 [&::-webkit-scrollbar]:hidden">
                    {kitchens.map((kitchen) => (
                      <a
                        key={kitchen.id}
                        href={`#kitchen-${slugify(kitchen.slug || kitchen.name)}`}
                        className={cn(
                          "shrink-0 rounded-full border-2 border-neutral-200 bg-white px-4 py-2 text-[0.8125rem] font-extrabold text-neutral-900 transition-colors sm:px-5 sm:py-2.5 sm:text-[0.875rem]",
                          "hover:border-[#FF7D29] hover:bg-[#FF7D29] hover:text-white",
                        )}
                      >
                        {kitchen.name}
                      </a>
                    ))}
                  </div>
                </nav>
              ) : null}
            </div>
          </div>
        </section>

        <OutletDealsRail
          outletName={outlet.name}
          outletCode={outlet.code}
          kitchenCount={kitchens.length}
          dishCount={totalDishes}
          fromPriceLabel={fromLabel}
        />

        <div className="mt-8 sm:mt-10">
          {deferredSearch.trim() && filteredCount === 0 ? (
            <p className="mb-6 rounded-2xl border-2 border-neutral-200 bg-white px-4 py-4 text-center text-sm font-bold text-neutral-900">
              No dishes match &ldquo;{deferredSearch.trim()}&rdquo;. Try another
              keyword.
            </p>
          ) : deferredSearch.trim() ? (
            <p className="mb-6 text-sm font-bold tracking-tight text-neutral-900">
              {filteredCount} result{filteredCount === 1 ? "" : "s"} in this menu
            </p>
          ) : null}

          <OutletMenuExplorer outletMenu={filteredMenu} locale={locale} />
        </div>
      </div>
    </div>
  );
}
