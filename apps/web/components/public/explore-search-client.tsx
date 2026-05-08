"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  Leaf,
  MapPin,
  Search,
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
  outletQuerySuffix?: string;
  preorderScheduleLine?: string | null;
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
  outletQuerySuffix = "",
  preorderScheduleLine = null,
}: ExploreSearchClientProps) {
  const urlParams = useSearchParams();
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
      const p = new URLSearchParams(urlParams.toString());
      if (query.trim()) p.set("q", query.trim());
      else p.delete("q");
      p.set("quick", quickMode);
      if (quickMode === "pre-order") {
        const d = urlParams.get("date");
        const s = urlParams.get("slot");
        if (d) {
          p.set("date", d);
          if (s) p.set("slot", s);
          p.set("orderTiming", "pre_order");
        }
      } else {
        p.delete("date");
        p.delete("slot");
        p.delete("orderTiming");
      }
      window.history.replaceState(
        null,
        "",
        `/search/explore?${p.toString()}`,
      );
    });
  }

  return (
    <div className="animate-in fade-in relative min-h-[calc(100dvh-8rem)] bg-background duration-300">
      <div
        style={{ viewTransitionName: "primetime-search-bar" }}
        className="sticky top-0 z-30 border-b border-primary-100 bg-background pb-3 pt-3 sm:pt-4"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 sm:gap-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-surface-warm hover:text-primary-700"
              asChild
            >
              <Link href="/" aria-label="Back to home">
                <ArrowLeft className="size-5" strokeWidth={2.25} />
              </Link>
            </Button>
            <form onSubmit={onSubmit} className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-primary sm:left-4" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dishes, kitchens, outlets, cuisines…"
                className="h-12 rounded-2xl border-2 border-primary-100 bg-card pl-11 pr-[5.5rem] text-[0.9375rem] font-medium text-foreground shadow-none transition-[border-color] placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-0 sm:h-14 sm:pl-12 sm:pr-24 sm:text-[1rem]"
                autoComplete="off"
                name="q"
              />
              <Button
                type="submit"
                className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-xl bg-primary px-3.5 text-[0.75rem] font-bold text-primary-foreground shadow-none hover:bg-primary/90 sm:right-2 sm:h-10 sm:px-5 sm:text-[0.8125rem]"
              >
                Search
              </Button>
            </form>
          </div>

          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[0.7rem] font-bold transition sm:h-10 sm:px-3 sm:text-[0.75rem]",
                vegOnly
                  ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                  : "border-primary-100 bg-card text-muted-foreground hover:bg-surface-warm",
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
                  className="h-9 shrink-0 gap-1.5 rounded-xl border border-primary bg-primary px-2.5 text-[0.75rem] font-bold text-primary-foreground hover:bg-primary/90 sm:h-10 sm:px-3 sm:text-[0.8125rem]"
                >
                  <ArrowUpDown className="size-3.5 text-primary-foreground" strokeWidth={2.25} />
                  <span className="max-w-[7rem] truncate sm:max-w-[9rem]">
                    {SORTS.find((s) => s.key === sort)?.label ?? "Sort"}
                  </span>
                  <ChevronDown className="size-3.5 text-primary-foreground/90" strokeWidth={2.25} />
                </Button>
              </DropdownMenuPrimitive.Trigger>
              <DropdownMenuPrimitive.Portal>
                <DropdownMenuPrimitive.Content
                  side="bottom"
                  align="start"
                  sideOffset={6}
                  className={cn(
                    "z-[100] min-w-[11rem] overflow-hidden rounded-xl border border-primary-200 bg-surface-warm p-1",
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
                            ? "bg-primary text-primary-foreground focus:bg-primary/90 data-highlighted:bg-primary/90"
                            : "text-primary-800 focus:bg-primary-100 data-highlighted:bg-primary-100",
                        )}
                        onSelect={() => setSort(key)}
                      >
                        <span>{label}</span>
                        {active ? (
                          <Check
                            className="ml-auto size-3.5 shrink-0 text-primary-foreground"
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
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-primary-100 bg-card text-primary-800 hover:border-primary-200 hover:bg-surface-warm",
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            ) : (
              <div className="min-w-0 flex-1" aria-hidden />
            )}
          </div>
        </div>
      </div>

      {preorderScheduleLine ?
        <div className="flex items-center justify-center gap-2 border-b border-primary-100 bg-primary/[0.06] px-4 py-2 text-[0.75rem] font-semibold text-primary-800 sm:text-[0.8125rem]">
          <Clock className="size-3.5 shrink-0 text-primary" strokeWidth={2.25} aria-hidden />
          {preorderScheduleLine}
        </div>
      : null}

      <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-primary-200 bg-card px-6 py-16 text-center">
            <Search className="mx-auto size-12 text-primary-200" />
            <p className="mt-4 text-lg font-bold text-foreground">
              No plates match that search
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Try a shorter keyword, a cuisine chip above, or clear filters — we
              search dish names, kitchens, and cities together.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-6 rounded-full border-primary-200 font-semibold text-primary-700 hover:bg-surface-warm"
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
                    href={`/outlets/${item.outletCode}${outletQuerySuffix}`}
                    className="block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-primary-100 bg-card shadow-none transition-colors hover:border-primary">
                      <div className="relative aspect-[10/12] w-full min-h-[12.5rem] overflow-hidden bg-muted sm:min-h-[14.5rem]">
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
                          <span className="truncate rounded-full border border-white/60 bg-white/95 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-primary-700">
                            {item.categoryName}
                          </span>
                          <span className="truncate rounded-full border border-white/60 bg-white/95 px-2 py-0.5 text-[0.6rem] font-semibold text-foreground/80">
                            {item.outletName}
                          </span>
                        </div>
                        <div className="absolute right-2 top-2 z-[1] flex items-center gap-0.5 rounded-full border border-white/50 bg-white/95 px-1.5 py-0.5 text-[0.6rem] font-semibold text-foreground/80 sm:right-2.5 sm:top-2.5">
                          <MapPin className="size-2.5 text-primary" />
                          {item.outletCity}
                        </div>

                        <div className="absolute inset-x-0 bottom-0 z-[1] bg-gradient-to-t from-neutral-900/90 via-neutral-900/45 to-transparent pt-14 pb-2.5 pl-2.5 pr-2 sm:pb-3 sm:pl-3 sm:pr-2.5">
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
                            <span className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-primary px-3 text-[0.6875rem] font-bold text-primary-foreground sm:h-9 sm:px-4 sm:text-[0.75rem]">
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
