"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import {
  ArrowLeft,
  ArrowUpDown,
  Clock,
  MapPin,
  Search,
  Sparkles,
  Tag,
  UtensilsCrossed,
  X,
} from "lucide-react";

import { KitchenMenuSection } from "@/components/public/kitchen-menu-section";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CartMode } from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type {
  EffectiveOutletAvailabilityDto,
} from "@repo/shared";
import { OutletClosedNotice } from "@/components/public/outlet-closed-notice";
import type {
  Kitchen,
  MarketSnapshot,
  MenuItem,
  OutletMenu,
} from "@/lib/public-api";

type FoodFilter = "all" | "veg" | "non-veg";
type SortMode = "default" | "price-asc" | "price-desc";

function countKitchenItems(kitchen: Kitchen) {
  return kitchen.categories.reduce((a, c) => a + c.menuItems.length, 0);
}

function lowestPriceLabel(kitchen: Kitchen, locale: string) {
  const items = kitchen.categories.flatMap((c) => c.menuItems);
  if (items.length === 0) return null;
  const min = Math.min(...items.map((i) => i.priceMinor));
  return formatMoney(min, items[0]!.currency, locale);
}

function matchesQuery(item: MenuItem, categoryName: string, q: string) {
  if (!q) return true;
  const hay = [item.name, item.description ?? "", categoryName]
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

function matchesFood(item: MenuItem, food: FoodFilter) {
  if (food === "all") return true;
  if (food === "veg") return item.foodType === "veg";
  // non-veg bucket also includes egg dishes
  return item.foodType === "non-veg" || item.foodType === "egg";
}

function applyFilters(
  kitchen: Kitchen,
  query: string,
  food: FoodFilter,
  selectedCategorySlugs: Set<string>,
  offersOnly: boolean,
  sort: SortMode,
): Kitchen {
  const q = query.trim().toLowerCase();
  const categories = kitchen.categories
    .filter(
      (c) =>
        selectedCategorySlugs.size === 0 || selectedCategorySlugs.has(c.slug),
    )
    .map((category) => {
      const items = category.menuItems.filter(
        (item) =>
          matchesQuery(item, category.name, q) &&
          matchesFood(item, food) &&
          (!offersOnly || Boolean(item.offerLabel)),
      );
      const sorted =
        sort === "price-asc"
          ? [...items].sort((a, b) => a.priceMinor - b.priceMinor)
          : sort === "price-desc"
            ? [...items].sort((a, b) => b.priceMinor - a.priceMinor)
            : items;
      return { ...category, menuItems: sorted };
    })
    .filter((c) => c.menuItems.length > 0);
  return { ...kitchen, categories };
}

type KitchenDetailViewProps = {
  outlet: OutletMenu["outlet"];
  kitchen: Kitchen;
  market: MarketSnapshot;
  locale: string;
  cartMode: CartMode;
  allKitchensHref: string;
  availability: EffectiveOutletAvailabilityDto | null;
};

function scrollToMenuItemAnchor(anchorId: string) {
  const element = document.getElementById(anchorId);
  if (!element) return false;
  element.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}

export function KitchenDetailView({
  outlet,
  kitchen,
  locale,
  cartMode,
  allKitchensHref,
  availability,
}: KitchenDetailViewProps) {
  const [menuSearch, setMenuSearch] = useState("");
  const [food, setFood] = useState<FoodFilter>("all");
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(
    new Set(),
  );
  const [offersOnly, setOffersOnly] = useState(false);
  const [sort, setSort] = useState<SortMode>("default");

  const deferredSearch = useDeferredValue(menuSearch);

  useEffect(() => {
    const scrollFromHash = () => {
      const anchorId = window.location.hash.replace(/^#/, "");
      if (!anchorId) return;
      scrollToMenuItemAnchor(anchorId);
    };

    scrollFromHash();
    const retryId = window.setTimeout(scrollFromHash, 100);
    window.addEventListener("hashchange", scrollFromHash);

    return () => {
      window.clearTimeout(retryId);
      window.removeEventListener("hashchange", scrollFromHash);
    };
  }, [kitchen]);

  const filteredKitchen = useMemo(
    () =>
      applyFilters(
        kitchen,
        deferredSearch,
        food,
        selectedCategories,
        offersOnly,
        sort,
      ),
    [kitchen, deferredSearch, food, selectedCategories, offersOnly, sort],
  );

  const totalDishes = countKitchenItems(kitchen);
  const filteredCount = countKitchenItems(filteredKitchen);
  const fromLabel = lowestPriceLabel(kitchen, locale);
  const offersAvailable = kitchen.categories.some((c) =>
    c.menuItems.some((i) => i.offerLabel),
  );

  const activeFilterCount =
    (food !== "all" ? 1 : 0) +
    selectedCategories.size +
    (offersOnly ? 1 : 0) +
    (sort !== "default" ? 1 : 0);

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const clearAll = () => {
    setFood("all");
    setSelectedCategories(new Set());
    setOffersOnly(false);
    setSort("default");
  };

  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-6">
        {availability && !availability.instantOrderingOpen ? (
          <div className="mb-5">
            <OutletClosedNotice availability={availability} locale={locale} />
          </div>
        ) : null}
        <section
          className="overflow-hidden rounded-2xl border-2 border-border bg-card sm:rounded-3xl"
          aria-label="Kitchen"
        >
          {/* Warm hero — distinct from the outlet's solid-orange hero */}
          <div className="relative bg-surface-warm px-5 pb-6 pt-5 sm:px-8 sm:pb-8 sm:pt-7">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl border-2 border-primary/30 bg-primary/10 sm:size-12">
                  <UtensilsCrossed
                    className="size-5 text-primary sm:size-[1.35rem]"
                    strokeWidth={2.25}
                    aria-hidden
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[0.58rem] font-black uppercase leading-none tracking-[0.28em] text-muted-foreground sm:text-[0.6rem]">
                    Kitchen
                  </p>
                  <p className="mt-1.5 flex items-center gap-1 text-[0.7rem] font-bold text-muted-foreground sm:text-[0.75rem]">
                    <MapPin
                      className="size-3 shrink-0 text-primary"
                      strokeWidth={2.5}
                    />
                    {outlet.city}
                  </p>
                </div>
              </div>
              <Link
                href={allKitchensHref}
                className="inline-flex shrink-0 items-center gap-2 rounded-2xl border-2 border-primary/25 bg-card px-3 py-2 text-xs font-extrabold text-primary transition-colors hover:bg-primary/5 sm:px-4 sm:py-2.5 sm:text-sm"
              >
                <ArrowLeft className="size-4" strokeWidth={2.5} aria-hidden />
                All kitchens
              </Link>
            </div>

            <div className="mt-6 border-l-4 border-primary pl-4 sm:mt-8">
              <h1 className="max-w-[16ch] text-[1.75rem] font-black leading-[0.95] tracking-[-0.045em] text-foreground sm:max-w-[20ch] sm:text-[2.25rem] md:text-[2.75rem]">
                {kitchen.name}
              </h1>
              <p className="mt-3 max-w-md text-[0.8125rem] font-medium leading-relaxed text-muted-foreground sm:text-[0.875rem]">
                Browse the full menu — search, filter by category, and find your
                favourites.
              </p>
            </div>

            {/* Inline stat chips */}
            <div className="mt-5 flex flex-wrap gap-2 sm:mt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[0.75rem] font-extrabold text-foreground">
                <UtensilsCrossed
                  className="size-3.5 text-primary"
                  strokeWidth={2.25}
                  aria-hidden
                />
                {kitchen.categories.length}{" "}
                {kitchen.categories.length === 1 ? "category" : "categories"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[0.75rem] font-extrabold text-foreground">
                <Sparkles
                  className="size-3.5 text-primary"
                  strokeWidth={2.25}
                  aria-hidden
                />
                {totalDishes} dishes
              </span>
              {fromLabel ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[0.75rem] font-extrabold text-foreground">
                  <Tag
                    className="size-3.5 text-primary"
                    strokeWidth={2.25}
                    aria-hidden
                  />
                  From {fromLabel}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[0.75rem] font-extrabold text-foreground">
                <Clock
                  className="size-3.5 text-primary"
                  strokeWidth={2.25}
                  aria-hidden
                />
                20–30 min
              </span>
            </div>
          </div>

          {/* Search & filters — directly below hero, no overlap card */}
          <div className="border-t border-border px-4 py-4 sm:px-6 sm:py-5 md:px-8 md:py-6">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="kitchen-menu-search"
                  className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground"
                >
                  Find a dish
                </label>
              </div>
              <div className="relative rounded-2xl border-2 border-border bg-card p-1 transition-colors focus-within:border-primary sm:rounded-[1.125rem]">
                <Search
                  className="pointer-events-none absolute left-5 top-1/2 z-[1] size-[1.125rem] -translate-y-1/2 text-primary sm:left-6 sm:size-5"
                  strokeWidth={2.25}
                  aria-hidden
                />
                <Input
                  id="kitchen-menu-search"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Search this kitchen…"
                  className="h-12 w-full rounded-[0.875rem] border-0 bg-card pl-12 pr-4 text-[0.9375rem] font-semibold text-foreground placeholder:font-medium placeholder:text-muted-foreground focus-visible:ring-0 sm:h-[3.25rem] sm:rounded-xl sm:pl-14 sm:text-[1rem]"
                  autoComplete="off"
                />
              </div>
            </div>

            {/* Filter toolbar */}
            <div className="mt-4 space-y-3 border-t border-border pt-4 sm:mt-5 sm:pt-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">
                  Filters
                </p>
                {activeFilterCount > 0 ? (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-extrabold text-primary hover:bg-surface-warm"
                  >
                    <X className="size-3" strokeWidth={2.5} />
                    Clear {activeFilterCount}
                  </button>
                ) : null}
              </div>

              {/* Food type segmented */}
              <div
                role="radiogroup"
                aria-label="Food type"
                className="flex w-full gap-1.5 rounded-xl border border-border bg-muted/40 p-1"
              >
                {(
                  [
                    { value: "all", label: "All" },
                    { value: "veg", label: "Veg" },
                    { value: "non-veg", label: "Non-veg" },
                  ] as const
                ).map((opt) => {
                  const active = food === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setFood(opt.value)}
                      className={cn(
                        "flex-1 rounded-lg px-3 py-1.5 text-[0.8125rem] font-extrabold transition-colors",
                        active
                          ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {opt.value !== "all" ? (
                          <FoodDot kind={opt.value} />
                        ) : null}
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Category pills */}
              <div className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {kitchen.categories.map((category) => {
                  const active = selectedCategories.has(category.slug);
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => toggleCategory(category.slug)}
                      aria-pressed={active}
                      className={cn(
                        "shrink-0 rounded-full border-2 px-3.5 py-1.5 text-[0.75rem] font-extrabold transition-colors sm:text-[0.8125rem]",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:border-primary/60",
                      )}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>

              {/* Offers + sort row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                {offersAvailable ? (
                  <button
                    type="button"
                    onClick={() => setOffersOnly((v) => !v)}
                    aria-pressed={offersOnly}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-[0.75rem] font-extrabold transition-colors sm:text-[0.8125rem]",
                      offersOnly
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-border bg-card text-foreground hover:border-emerald-500/60",
                    )}
                  >
                    <Tag className="size-3.5" strokeWidth={2.5} />
                    Offers only
                  </button>
                ) : (
                  <span />
                )}

                <div className="ml-auto flex items-center gap-2">
                  <ArrowUpDown
                    className="size-3.5 text-muted-foreground"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  <Select
                    value={sort}
                    onValueChange={(v) => setSort(v as SortMode)}
                  >
                    <SelectTrigger
                      className="h-9 w-[170px] rounded-full border-2 border-border bg-card text-[0.8125rem] font-extrabold"
                      aria-label="Sort dishes"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Sort: Default</SelectItem>
                      <SelectItem value="price-asc">
                        Price: Low → High
                      </SelectItem>
                      <SelectItem value="price-desc">
                        Price: High → Low
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-8 sm:mt-10">
          {filteredCount === 0 ? (
            <p className="mb-6 rounded-2xl border-2 border-border bg-card px-4 py-4 text-center text-sm font-bold text-foreground">
              No dishes match your filters.{" "}
              {activeFilterCount > 0 || deferredSearch.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    clearAll();
                    setMenuSearch("");
                  }}
                  className="font-extrabold text-primary underline underline-offset-2"
                >
                  Clear all
                </button>
              ) : null}
            </p>
          ) : deferredSearch.trim() || activeFilterCount > 0 ? (
            <p className="mb-6 text-sm font-bold tracking-tight text-foreground">
              {filteredCount} result{filteredCount === 1 ? "" : "s"} in this
              kitchen
            </p>
          ) : null}

          {filteredCount > 0 ? (
            <KitchenMenuSection
              kitchen={filteredKitchen}
              locale={locale}
              outletCode={outlet.code}
              outletName={outlet.name}
              cartMode={cartMode}
              hideHeader
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function FoodDot({ kind }: { kind: "veg" | "non-veg" }) {
  if (kind === "veg") {
    return (
      <span
        className="inline-block size-2.5 rounded-sm border-[1.5px] border-emerald-600 bg-emerald-600/20"
        aria-hidden
      />
    );
  }
  return (
    <span
      className="inline-block size-2.5 rounded-sm border-[1.5px] border-rose-700 bg-rose-700/20"
      aria-hidden
    />
  );
}
