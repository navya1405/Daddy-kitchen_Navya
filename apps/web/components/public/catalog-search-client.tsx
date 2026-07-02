"use client";

import Image from "next/image";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Search, X, MapPin, Loader2 } from "lucide-react";
import type { PublicMenuItemDto, PublicOutletMetadataDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useOutlets } from "@/hooks/use-outlets";
import {
  usePublicCatalogSearch,
  usePublicOutletKitchens,
} from "@/hooks/use-public-catalog";
import { SearchResultsSkeleton } from "@/components/public/search-results-skeleton";
import { formatMoney } from "@/lib/money";
import {
  buildPublicModeQuery,
  resolveMenuItemHref,
} from "@/lib/public-menu-links";
import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";

type CatalogSearchClientProps = {
  initialQuery: string;
  quickMode: "delivery" | "pre-order" | "take-away";
  catalogOptions: {
    orderTiming?: "instant" | "pre_order";
    fulfillmentType?: "delivery" | "pickup" | "walk_in";
    date?: string | null;
    slot?: string | null;
    preOrderMode?: "advance" | "pay_later" | null;
  };
  initialOutlets: PublicOutletMetadataDto[];
};

const MODE_LABEL = {
  delivery: "Delivery",
  "pre-order": "Pre-order",
  "take-away": "Take away",
} as const;

const MODE_TONE = {
  delivery: "bg-emerald-100 text-emerald-700 border-emerald-200",
  "pre-order": "bg-amber-100 text-amber-700 border-amber-200",
  "take-away": "bg-sky-100 text-sky-700 border-sky-200",
} as const;

const SEARCH_SUGGESTIONS = ["Biryani", "Paneer", "Pizza", "Burger", "Dessert"];

export function CatalogSearchClient({
  initialQuery,
  quickMode,
  catalogOptions,
  initialOutlets,
}: CatalogSearchClientProps) {
  const runtime = useRuntime();
  const [query, setQuery] = useState(initialQuery);
  const [outletCode, setOutletCode] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const outletsQuery = useOutlets({ initialData: initialOutlets });
  const kitchensQuery = usePublicOutletKitchens({
    outletCode,
    mode: catalogOptions,
  });
  const searchQuery = usePublicCatalogSearch({
    outletCode,
    query: deferredQuery,
    mode: catalogOptions,
  });
  const modeQuery = useMemo(
    () => buildPublicModeQuery(quickMode, catalogOptions),
    [quickMode, catalogOptions],
  );

  useEffect(() => {
    setOutletCode(
      getSelectedOutlet(runtime.market)?.selectedOutletCode ?? null,
    );
  }, [runtime.market]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const selectedOutlet = useMemo(() => {
    if (!outletCode) return null;
    return (
      (outletsQuery.data ?? []).find((outlet) => outlet.code === outletCode) ??
      null
    );
  }, [outletCode, outletsQuery.data]);

  const trimmedQuery = deferredQuery.trim();
  const hasQuery = trimmedQuery.length >= 2;
  const results = hasQuery ? (searchQuery.data ?? []) : [];
  const kitchenSlugById = kitchensQuery.data?.slugById ?? new Map<string, string>();
  const kitchenNameById = kitchensQuery.data?.nameById ?? new Map<string, string>();
  const outletCity =
    selectedOutlet?.city ?? selectedOutlet?.address ?? runtime.market;
  const isSearching =
    hasQuery && (searchQuery.isLoading || deferredQuery !== query);

  const resolveItemHref = (item: PublicMenuItemDto) => {
    if (!selectedOutlet) return null;
    const kitchenSlug = kitchenSlugById.get(item.kitchenId);
    if (!kitchenSlug) return null;
    return resolveMenuItemHref(
      selectedOutlet.code,
      kitchenSlug,
      item.slug,
      modeQuery,
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 md:py-8">
      <div className="grid gap-5">
        <header className="grid gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Search
          </h1>
          {selectedOutlet ? (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">
                {selectedOutlet.name} · {outletCity}
              </span>
              <span
                className={`ml-1 inline-flex h-5 items-center rounded-full border px-2 text-[0.65rem] font-semibold uppercase tracking-wide ${MODE_TONE[quickMode]}`}
              >
                {MODE_LABEL[quickMode]}
              </span>
            </p>
          ) : null}
        </header>

        <label className="group relative flex h-14 items-center gap-3 rounded-2xl border border-border bg-card px-5 shadow-sm transition-all focus-within:border-primary focus-within:shadow-md focus-within:ring-4 focus-within:ring-primary/10">
          {isSearching ? (
            <Loader2
              className="size-5 shrink-0 animate-spin text-primary"
              aria-hidden
            />
          ) : (
            <Search
              className="size-5 shrink-0 text-muted-foreground transition-colors group-focus-within:text-primary"
              aria-hidden
            />
          )}
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search dishes, kitchens, categories…"
            className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground/70 [appearance:textfield] [&::-webkit-search-cancel-button]:appearance-none"
            aria-label="Search dishes"
            autoComplete="off"
            enterKeyHint="search"
          />
          {query.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition hover:bg-muted-foreground/15 hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </label>

        {hasQuery && !isSearching && results.length > 0 ? (
          <div className="flex items-center justify-between text-sm">
            <p className="font-semibold">
              {results.length} {results.length === 1 ? "result" : "results"}
              <span className="font-normal text-muted-foreground">
                {" "}
                for &ldquo;{trimmedQuery}&rdquo;
              </span>
            </p>
            {selectedOutlet ? (
              <Badge
                variant="secondary"
                className="rounded-full px-2.5 py-0.5 text-[0.7rem] font-medium"
              >
                {selectedOutlet.name}
              </Badge>
            ) : null}
          </div>
        ) : null}

        {!selectedOutlet ? (
          <EmptyState
            title="No outlet selected"
            description="Pick an outlet to start searching."
          />
        ) : trimmedQuery.length === 0 ? (
          <EmptyState
            title="What are you craving?"
            description={`Search dishes available at ${selectedOutlet.name}.`}
          >
            <div className="flex flex-col items-center gap-2.5">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Popular searches
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {SEARCH_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setQuery(suggestion);
                      inputRef.current?.focus();
                    }}
                    className="inline-flex h-9 items-center rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground/80 shadow-sm transition hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </EmptyState>
        ) : trimmedQuery.length < 2 ? (
          <EmptyState
            title="Keep typing"
            description="Enter at least 2 characters to see results."
          />
        ) : isSearching ? (
          <SearchResultsSkeleton />
        ) : results.length === 0 ? (
          <EmptyState
            title={`No results for “${trimmedQuery}”`}
            description="Try a different search or browse the full menu."
            action={
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full"
              >
                <Link href={`/outlets/${selectedOutlet.code}`}>
                  Browse menu
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((item) => {
              const kitchenName =
                kitchenNameById.get(item.kitchenId) ?? item.categoryName;
              const itemHref = resolveItemHref(item);
              const isVeg = item.foodType === "veg";
              return (
                <SearchResultCard
                  key={item.id}
                  item={item}
                  itemHref={itemHref}
                  kitchenName={kitchenName}
                  isVeg={isVeg}
                  locale={runtime.locale}
                  kitchensLoading={kitchensQuery.isLoading}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function SearchResultCard(props: {
  item: PublicMenuItemDto;
  itemHref: string | null;
  kitchenName: string;
  isVeg: boolean;
  locale: string;
  kitchensLoading: boolean;
}) {
  const { item, itemHref, kitchenName, isVeg, locale, kitchensLoading } = props;

  const content = (
    <CardContent className="flex gap-3 p-3">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-black/[0.04]">
        <SearchResultImage item={item} isVeg={isVeg} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold leading-snug transition-colors group-hover:text-primary">
            {item.name}
          </h3>
          <p className="line-clamp-2 text-[0.75rem] leading-snug text-muted-foreground">
            {item.description || item.categoryName}
          </p>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
          <div className="min-w-0">
            <p className="text-sm font-extrabold tabular-nums">
              {formatMoney(item.priceMinor, item.currencyCode, locale)}
            </p>
            <p className="truncate text-[0.65rem] text-muted-foreground">
              {kitchenName}
            </p>
          </div>
          {itemHref ? (
            <span className="inline-flex h-7 shrink-0 items-center rounded-full border border-border bg-background px-3 text-[0.7rem] font-bold">
              View
            </span>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="h-7 shrink-0 rounded-full px-3 text-[0.7rem] font-bold"
              disabled={kitchensLoading}
            >
              {kitchensLoading ? "…" : "View"}
            </Button>
          )}
        </div>
      </div>
    </CardContent>
  );

  return (
    <Card className="group overflow-hidden rounded-2xl border-border/70 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      {itemHref ? (
        <Link href={itemHref} className="block">
          {content}
        </Link>
      ) : (
        content
      )}
    </Card>
  );
}

function SearchResultImage({
  item,
  isVeg,
}: {
  item: PublicMenuItemDto;
  isVeg: boolean;
}) {
  return (
    <>
      <Image
        src={item.imageUrl ?? "/images/signature-bowl.jpg"}
        alt=""
        fill
        sizes="96px"
        loading="lazy"
        className="object-cover transition-transform duration-300 group-hover:scale-105"
      />
      <span
        className={`absolute left-1.5 top-1.5 flex size-4 items-center justify-center rounded-sm border bg-white ${
          isVeg ? "border-emerald-600" : "border-red-600"
        }`}
        aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
        title={isVeg ? "Vegetarian" : "Non-vegetarian"}
      >
        <span
          className={`size-1.5 rounded-full ${
            isVeg ? "bg-emerald-600" : "bg-red-600"
          }`}
        />
      </span>
    </>
  );
}

function EmptyState(props: {
  title: string;
  description: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-b from-card to-muted/30 px-6 py-12 text-center shadow-sm sm:py-16">
      <div
        className="pointer-events-none absolute -left-12 -top-12 size-36 rounded-full bg-primary/10 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-14 -right-10 size-40 rounded-full bg-primary/[0.07] blur-3xl"
        aria-hidden
      />
      <div className="relative flex flex-col items-center gap-4">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
          <Search className="size-8" aria-hidden />
        </div>
        <div className="grid gap-1.5">
          <h2 className="text-xl font-bold tracking-tight">{props.title}</h2>
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
            {props.description}
          </p>
        </div>
        {props.children ? <div className="mt-1">{props.children}</div> : null}
        {props.action ? <div className="mt-2">{props.action}</div> : null}
      </div>
    </div>
  );
}
