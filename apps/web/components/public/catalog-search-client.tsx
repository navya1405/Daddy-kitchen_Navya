"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { PublicKitchenDto, PublicOutletMetadataDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useOutlets } from "@/hooks/use-outlets";
import { usePublicCatalogSearch } from "@/hooks/use-public-catalog";
import { formatMoney } from "@/lib/money";
import { getSelectedOutlet } from "@/lib/storage/selected-outlet";
import { useRuntime } from "@/providers/runtime-provider";

type CatalogSearchClientProps = {
  initialQuery: string;
  quickMode: "delivery" | "pre-order" | "take-away";
  catalogOptions: {
    orderTiming?: "instant" | "pre_order";
    fulfillmentType?: "delivery" | "pickup" | "walk_in";
    date?: string | null;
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
  const outletsQuery = useOutlets({ initialData: initialOutlets });
  const searchQuery = usePublicCatalogSearch({
    outletCode,
    query: deferredQuery,
    mode: catalogOptions,
  });

  useEffect(() => {
    setOutletCode(getSelectedOutlet(runtime.market)?.selectedOutletCode ?? null);
  }, [runtime.market]);

  const selectedOutlet = useMemo(() => {
    if (!outletCode) return null;
    return (
      (outletsQuery.data ?? []).find((outlet) => outlet.code === outletCode) ?? null
    );
  }, [outletCode, outletsQuery.data]);

  const trimmedQuery = deferredQuery.trim();
  const hasQuery = trimmedQuery.length >= 2;
  const results = hasQuery ? (searchQuery.data ?? []) : [];
  const kitchenById = new Map<string, PublicKitchenDto>();
  const outletCity =
    selectedOutlet?.city ?? selectedOutlet?.address ?? runtime.market;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 md:py-8">
      <div className="grid gap-5">
        <label className="flex h-12 items-center gap-3 rounded-full border border-border bg-background px-4 shadow-sm focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/20">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search dishes"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            aria-label="Search dishes"
          />
        </label>

        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span
            className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold ${MODE_TONE[quickMode]}`}
          >
            {MODE_LABEL[quickMode]}
          </span>
          {selectedOutlet ? (
            <span className="truncate">
              {selectedOutlet.name} · {outletCity}
            </span>
          ) : null}
          {hasQuery && results.length > 0 ? (
            <span className="ml-auto text-xs">
              {results.length} {results.length === 1 ? "dish" : "dishes"}
            </span>
          ) : null}
        </div>

        {!selectedOutlet ? (
          <SearchCard title="No outlet selected" description="Pick an outlet to start searching." />
        ) : trimmedQuery.length === 0 ? (
          <SearchCard title="Start typing to search" description={`Find dishes from ${selectedOutlet.name}.`} />
        ) : trimmedQuery.length < 2 ? (
          <SearchCard title="Keep typing" description="Enter at least 2 characters." />
        ) : searchQuery.isLoading || deferredQuery !== query ? (
          <SearchCard title="Searching" description="Checking available dishes..." />
        ) : results.length === 0 ? (
          <SearchCard title="No dishes found" description="Try another search." />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
            {results.map((item) => {
              const kitchen = kitchenById.get(item.kitchenId);
              return (
                <Card key={item.id} className="overflow-hidden rounded-xl shadow-none">
                  <div className="flex gap-3 p-3">
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted ring-1 ring-black/[0.06] sm:size-[5.25rem]">
                      <img
                        src={item.imageUrl ?? "/images/signature-bowl.jpg"}
                        alt=""
                        width={128}
                        height={128}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                      <CardHeader className="gap-1 p-0">
                        <CardTitle className="text-base font-bold leading-snug">
                          {item.name}
                        </CardTitle>
                        <CardDescription className="line-clamp-2 text-[0.75rem] leading-snug">
                          {item.description || item.categoryName}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 p-0 pt-2">
                        <div>
                          <p className="text-sm font-black tabular-nums">
                            {formatMoney(
                              item.priceMinor,
                              item.currencyCode,
                              runtime.locale,
                            )}
                          </p>
                          <p className="text-[0.65rem] text-muted-foreground">
                            {(kitchen?.name ?? item.categoryName)} · {outletCity}
                          </p>
                        </div>
                        <Button size="sm" className="h-8 shrink-0 rounded-full px-3 text-[0.7rem] font-bold" asChild>
                          <Link href={`/outlets/${selectedOutlet.code}`}>View menu</Link>
                        </Button>
                      </CardContent>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {hasQuery && results.length > 0 ? (
          <div className="flex justify-center">
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
              Results from {selectedOutlet?.name}
            </Badge>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SearchCard(props: { title: string; description: string }) {
  return (
    <Card className="rounded-2xl text-center">
      <CardHeader className="items-center gap-2 pb-2">
        <Search className="size-10 text-muted-foreground/40" />
        <CardTitle className="text-xl">{props.title}</CardTitle>
        <CardDescription>{props.description}</CardDescription>
      </CardHeader>
    </Card>
  );
}
