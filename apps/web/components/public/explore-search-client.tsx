"use client";

import Link from "next/link";
import {
  useDeferredValue,
  useMemo,
  useState,
  useTransition,
  type FormEvent,
} from "react";

import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronDown,
  Clock,
  Flame,
  Leaf,
  Search,
  Star,
} from "lucide-react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export type ExploreMenuItem = {
  id: string;
  outletCode: string;
  outletName: string;
  outletCity: string;
  kitchenName: string;
  kitchenSlug: string;
  categoryName: string;
  itemId: string;
  itemName: string;
  itemDescription: string | null;
  itemImageUrl: string;
  priceMinor: number;
  currency: string;
};

type SortKey = "relevance" | "price-asc" | "price-desc" | "name";

function demoRating(id: string) {
  const n = id
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return (4 + (n % 9) / 10).toFixed(1);
}

function demoEta(id: string) {
  const lo = 18 + (id.length % 8);
  return `${lo}–${lo + 10} min`;
}

function matchesQuery(item: ExploreMenuItem, q: string) {
  if (!q.trim()) return true;
  const hay = [
    item.itemName,
    item.itemDescription ?? "",
    item.kitchenName,
    item.categoryName,
    item.outletName,
    item.outletCity,
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(q.trim().toLowerCase());
}

type ExploreSearchClientProps = {
  locale: string;
  initialItems: ExploreMenuItem[];
  initialCategories: string[];
  initialQuery: string;
  quickMode: string;
};

const SORTS: { key: SortKey; label: string }[] = [
  { key: "relevance", label: "Relevance" },
  { key: "price-asc", label: "Price ↑" },
  { key: "price-desc", label: "Price ↓" },
  { key: "name", label: "A–Z" },
];

export function ExploreSearchClient({
  locale,
  initialItems,
  initialCategories,
  initialQuery,
  quickMode,
}: ExploreSearchClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const deferredQ = useDeferredValue(query);
  const [sort, setSort] = useState<SortKey>("relevance");
  const [vegOnly, setVegOnly] = useState(false);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => {
    let list = initialItems.filter((i) => matchesQuery(i, deferredQ));
    if (vegOnly) {
      list = list.filter((i) => {
        const t = `${i.itemName} ${i.itemDescription ?? ""}`.toLowerCase();
        return (
          t.includes("veg") &&
          !t.includes("non-veg") &&
          !t.includes("chicken") &&
          !t.includes("mutton")
        );
      });
    }
    const q = deferredQ.trim().toLowerCase();
    const scored = list.map((item) => {
      let score = 0;
      if (q) {
        if (item.itemName.toLowerCase().startsWith(q)) score += 40;
        else if (item.itemName.toLowerCase().includes(q)) score += 25;
        if (item.kitchenName.toLowerCase().includes(q)) score += 12;
        if (item.categoryName.toLowerCase().includes(q)) score += 8;
      }
      return { item, score };
    });
    scored.sort((a, b) => b.score - a.score);
    list = scored.map((s) => s.item);

    if (sort === "price-asc") {
      list = [...list].sort((a, b) => a.priceMinor - b.priceMinor);
    } else if (sort === "price-desc") {
      list = [...list].sort((a, b) => b.priceMinor - a.priceMinor);
    } else if (sort === "name") {
      list = [...list].sort((a, b) =>
        a.itemName.localeCompare(b.itemName, undefined, {
          sensitivity: "base",
        }),
      );
    }
    return list;
  }, [initialItems, deferredQ, sort, vegOnly]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    startTransition(() => {
      const p = new URLSearchParams();
      if (query.trim()) p.set("q", query.trim());
      p.set("quick", quickMode);
      window.history.replaceState(null, "", `/search/explore?${p.toString()}`);
    });
  }

  return (
    <div className="animate-in fade-in relative min-h-[calc(100dvh-8rem)] bg-white duration-300">
      <div
        style={{ viewTransitionName: "primetime-search-bar" }}
        className="sticky top-0 z-30 border-b border-orange-100 bg-white pb-3 pt-3 sm:pt-4"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 sm:gap-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="size-11 shrink-0 rounded-full text-neutral-700 hover:bg-orange-50 hover:text-[#c2410c]"
              asChild
            >
              <Link href="/" aria-label="Back to home">
                <ArrowLeft className="size-5" strokeWidth={2.25} />
              </Link>
            </Button>
            <form onSubmit={onSubmit} className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-[#FF7D29] sm:left-4" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dishes, kitchens, outlets, cuisines…"
                className="h-12 rounded-2xl border-2 border-orange-100 bg-white pl-11 pr-[5.5rem] text-[0.9375rem] font-medium text-neutral-900 shadow-none transition-[border-color] placeholder:text-neutral-400 focus-visible:border-[#FF7D29] focus-visible:ring-0 sm:h-14 sm:pl-12 sm:pr-24 sm:text-[1rem]"
                autoComplete="off"
                name="q"
              />
              <Button
                type="submit"
                className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-xl bg-[#FF7D29] px-3.5 text-[0.75rem] font-bold text-white shadow-none hover:bg-[#ff6f14] hover:text-white sm:right-2 sm:h-10 sm:px-5 sm:text-[0.8125rem]"
              >
                Search
              </Button>
            </form>
          </div>

          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            {initialCategories.length > 0 ? (
              <div
                className="flex min-h-[2.25rem] min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-2 [&::-webkit-scrollbar]:hidden"
                role="list"
                aria-label="Cuisine shortcuts"
              >
                {initialCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="listitem"
                    onClick={() => setQuery(cat)}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1.5 text-left text-[0.75rem] font-semibold transition sm:px-3.5 sm:text-[0.8125rem]",
                      query.toLowerCase() === cat.toLowerCase()
                        ? "border-[#FF7D29] bg-[#FF7D29] text-white"
                        : "border-orange-100 bg-white text-[#9a3412] hover:border-orange-200 hover:bg-orange-50",
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            ) : (
              <div className="min-w-0 flex-1" aria-hidden />
            )}

            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[0.7rem] font-bold transition sm:h-10 sm:px-3 sm:text-[0.75rem]",
                vegOnly
                  ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                  : "border-orange-100 bg-white text-neutral-600 hover:bg-orange-50/80",
              )}
            >
              <Leaf className="size-3.5 shrink-0" strokeWidth={2.5} />
              <span className="max-w-[4.25rem] truncate sm:max-w-none">Veg forward</span>
            </button>

            <DropdownMenuPrimitive.Root modal={false}>
              <DropdownMenuPrimitive.Trigger asChild>
                <Button
                  type="button"
                  variant="default"
                  className="h-9 shrink-0 gap-1.5 rounded-xl border border-[#ff944d] bg-[#FF7D29] px-2.5 text-[0.75rem] font-bold text-white hover:bg-[#ff6f14] sm:h-10 sm:px-3 sm:text-[0.8125rem]"
                >
                  <ArrowUpDown className="size-3.5 text-white" strokeWidth={2.25} />
                  <span className="max-w-[7rem] truncate sm:max-w-[9rem]">
                    {SORTS.find((s) => s.key === sort)?.label ?? "Sort"}
                  </span>
                  <ChevronDown className="size-3.5 text-white/90" strokeWidth={2.25} />
                </Button>
              </DropdownMenuPrimitive.Trigger>
              <DropdownMenuPrimitive.Portal>
                <DropdownMenuPrimitive.Content
                  side="bottom"
                  align="end"
                  sideOffset={6}
                  className={cn(
                    "z-[100] min-w-[11rem] overflow-hidden rounded-xl border border-[#ffd4b8] bg-[#fffaf7] p-1",
                    "data-[side=bottom]:animate-in data-[side=bottom]:fade-in-0 data-[side=bottom]:zoom-in-95",
                    "origin-(--radix-dropdown-menu-content-transform-origin)",
                  )}
                >
                  {SORTS.map(({ key, label }) => {
                    const active = sort === key;
                    return (
                      <DropdownMenuPrimitive.Item
                        key={key}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-[0.8125rem] font-semibold outline-none",
                          active
                            ? "bg-[#FF7D29] text-white focus:bg-[#ff6f14] data-highlighted:bg-[#ff6f14]"
                            : "text-[#9a3412] focus:bg-orange-100 data-highlighted:bg-orange-100",
                        )}
                        onSelect={() => setSort(key)}
                      >
                        <span>{label}</span>
                        {active ? (
                          <Check
                            className="ml-auto size-3.5 shrink-0 text-white"
                            strokeWidth={2.5}
                            aria-hidden
                          />
                        ) : null}
                      </DropdownMenuPrimitive.Item>
                    );
                  })}
                </DropdownMenuPrimitive.Content>
              </DropdownMenuPrimitive.Portal>
            </DropdownMenuPrimitive.Root>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-neutral-800">
              {filtered.length}{" "}
              {filtered.length === 1 ? "match" : "matches"}
              {deferredQ.trim() ? (
                <span className="font-medium text-neutral-500">
                  {" "}
                  for &ldquo;{deferredQ.trim()}&rdquo;
                </span>
              ) : null}
            </p>
            <p className="mt-0.5 text-xs text-neutral-500">
              Curated across outlets — prices include kitchen label.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-orange-100 bg-white px-3 py-2 text-xs font-medium text-neutral-600 shadow-none">
            <Flame className="size-4 text-orange-500" />
            Trending near you
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-orange-200 bg-white px-6 py-16 text-center">
            <Search className="mx-auto size-12 text-orange-200" />
            <p className="mt-4 text-lg font-bold text-neutral-800">
              No plates match that search
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">
              Try a shorter keyword, a cuisine chip above, or clear filters — we
              search dish names, kitchens, and cities together.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-6 rounded-full border-orange-200 font-semibold text-[#c2410c] hover:bg-orange-50"
              onClick={() => {
                setQuery("");
                setVegOnly(false);
              }}
            >
              Reset search
            </Button>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              return (
                <li key={item.id} className="group">
                  <Link
                    href={`/outlets/${item.outletCode}`}
                    className="block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#FF7D29] focus-visible:ring-offset-2"
                  >
                    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-none transition-colors hover:border-[#FF7D29]">
                    <div className="relative aspect-[10/12] w-full min-h-[12.5rem] overflow-hidden bg-neutral-100 sm:min-h-[14.5rem]">
                      <img
                        src={item.itemImageUrl}
                        alt=""
                        width={480}
                        height={576}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 size-full object-cover"
                      />
                      <div className="absolute left-2 top-2 z-[1] flex max-w-[calc(100%-4.5rem)] flex-wrap items-center gap-1 sm:left-2.5 sm:top-2.5">
                        <span className="truncate rounded-full border border-white/60 bg-white/95 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-[#c2410c]">
                          {item.categoryName}
                        </span>
                        <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-neutral-900/90 px-1.5 py-0.5 text-[0.6rem] font-bold text-amber-300">
                          <Star
                            className="size-2.5 fill-amber-300 text-amber-300"
                            aria-hidden
                          />
                          {demoRating(item.id)}
                        </span>
                      </div>
                      <div className="absolute right-2 top-2 z-[1] flex items-center gap-0.5 rounded-full border border-white/50 bg-white/95 px-1.5 py-0.5 text-[0.6rem] font-semibold text-neutral-700 sm:right-2.5 sm:top-2.5">
                        <Clock className="size-2.5 text-[#FF7D29]" />
                        {demoEta(item.id)}
                      </div>

                      <div className="absolute inset-x-0 bottom-0 z-[1] bg-gradient-to-t from-neutral-900/88 via-neutral-900/45 to-transparent pt-14 pb-2.5 pl-2.5 pr-2 sm:pb-3 sm:pl-3 sm:pr-2.5">
                        <h2 className="line-clamp-1 text-[0.9375rem] font-bold leading-tight tracking-tight text-white sm:text-base">
                          {item.itemName}
                        </h2>
                        <p className="mt-0.5 line-clamp-1 text-[0.65rem] font-medium text-white/80 sm:text-[0.6875rem]">
                          {item.kitchenName} · {item.outletCity}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <p className="text-base font-extrabold tabular-nums text-white sm:text-lg">
                            {formatMoney(
                              item.priceMinor,
                              item.currency,
                              locale,
                            )}
                          </p>
                          <span className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-[#FF7D29] px-3 text-[0.6875rem] font-bold text-white sm:h-9 sm:px-4 sm:text-[0.75rem]">
                            View menu
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
