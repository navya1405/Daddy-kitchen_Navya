import Link from "next/link";

import { Search } from "lucide-react";
import type { PublicKitchenDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import {
  earliestPreorderCalendarDay,
  isValidPreorderDateParam,
} from "@/lib/pre-order-schedule";
import {
  fetchHomepageBootstrap,
  fetchOutletMenuItems,
  type FetchOutletHomeOptions,
} from "@/lib/public-api";
import { parsePublicQuickMode } from "@/lib/public-quick-mode";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { readSelectedOutletCookie } from "@/lib/storage/selected-outlet-server";

type SearchPageProps = {
  searchParams: Promise<{
    q?: string;
    quick?: string;
    date?: string;
    slot?: string;
  }>;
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

function buildCatalogOptions(
  quick: ReturnType<typeof parsePublicQuickMode>,
  date: string | undefined,
  timeZone: string,
): FetchOutletHomeOptions {
  if (quick === "pre-order") {
    const now = Date.now();
    const validDate =
      date && isValidPreorderDateParam(date, timeZone, now)
        ? date
        : earliestPreorderCalendarDay(timeZone, now);
    return { orderTiming: "pre_order", date: validDate };
  }
  if (quick === "take-away") {
    return { orderTiming: "instant", fulfillmentType: "pickup" };
  }
  return { orderTiming: "instant", fulfillmentType: "delivery" };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "", quick, date } = await searchParams;
  const runtime = await getRequestRuntimeConfig();
  const quickMode = parsePublicQuickMode(quick);
  const catalogOptions = buildCatalogOptions(
    quickMode,
    date,
    runtime.market.timezone,
  );

  const persistedCode = await readSelectedOutletCookie();

  const bootstrap = await fetchHomepageBootstrap(runtime, {
    ...catalogOptions,
    outletCode: persistedCode,
  });

  const selectedOutlet = bootstrap?.selectedOutlet ?? null;
  const home = bootstrap?.home ?? null;

  const trimmedQuery = q.trim();
  const hasQuery = trimmedQuery.length > 0;

  const items =
    selectedOutlet && hasQuery
      ? await fetchOutletMenuItems(runtime, selectedOutlet.code, {
          ...catalogOptions,
          search: trimmedQuery,
        })
      : ([] as Awaited<ReturnType<typeof fetchOutletMenuItems>>);

  const kitchenById = new Map<string, PublicKitchenDto>();
  for (const kitchen of home?.kitchens ?? []) {
    kitchenById.set(kitchen.id, kitchen);
  }

  const results = items ?? [];
  const outletCity =
    selectedOutlet?.city ?? selectedOutlet?.address ?? runtime.market.market;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 md:py-8">
      <div className="grid gap-5">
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
          <Card className="rounded-2xl text-center">
            <CardHeader className="items-center gap-2 pb-2">
              <Search className="size-10 text-muted-foreground/40" />
              <CardTitle className="text-xl">No outlet available</CardTitle>
              <CardDescription>
                Pick an outlet from the home page to start searching.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center gap-3 pt-2">
              <Button variant="outline" className="rounded-full" asChild>
                <Link href="/">Go home</Link>
              </Button>
            </CardContent>
          </Card>
        ) : !hasQuery ? (
          <Card className="rounded-2xl text-center">
            <CardHeader className="items-center gap-2 pb-2">
              <Search className="size-10 text-muted-foreground/40" />
              <CardTitle className="text-xl">Start typing to search</CardTitle>
              <CardDescription>
                Find dishes from {selectedOutlet.name}.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : results.length === 0 ? (
          <Card className="rounded-2xl text-center">
            <CardHeader className="items-center gap-2 pb-2">
              <Search className="size-10 text-muted-foreground/40" />
              <CardTitle className="text-xl">No dishes found</CardTitle>
              <CardDescription>Try another search.</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
            {results.map((item) => {
              const kitchen = kitchenById.get(item.kitchenId);
              return (
                <Card
                  key={item.id}
                  className="overflow-hidden rounded-xl border-neutral-200 shadow-none transition-[box-shadow,border-color] hover:border-neutral-300 hover:shadow-sm"
                >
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
                          {item.description ||
                            (kitchen ? `From ${kitchen.name}.` : item.categoryName)}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 p-0 pt-2">
                        <div>
                          <p className="text-sm font-black tabular-nums">
                            {formatMoney(
                              item.priceMinor,
                              item.currencyCode,
                              runtime.market.locale,
                            )}
                          </p>
                          <p className="text-[0.65rem] text-muted-foreground">
                            {(kitchen?.name ?? item.categoryName)} · {outletCity}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          className="h-8 shrink-0 rounded-full px-3 text-[0.7rem] font-bold"
                          asChild
                        >
                          <Link
                            href={
                              kitchen
                                ? `/outlets/${selectedOutlet.code}/${encodeURIComponent(kitchen.slug)}`
                                : `/outlets/${selectedOutlet.code}`
                            }
                          >
                            View menu
                          </Link>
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
