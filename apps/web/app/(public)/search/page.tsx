import Link from "next/link";

import { Search } from "lucide-react";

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
  fetchActiveOutlets,
  fetchOutletMenu,
  type OutletMenu,
} from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type SearchPageProps = {
  searchParams: Promise<{
    q?: string;
  }>;
};

type SearchResult = {
  outlet: OutletMenu["outlet"];
  kitchen: OutletMenu["kitchens"][number];
  category: OutletMenu["kitchens"][number]["categories"][number];
  item: OutletMenu["kitchens"][number]["categories"][number]["menuItems"][number];
};

function uniqueCategoryNames(outletMenus: OutletMenu[]) {
  return Array.from(
    new Set(
      outletMenus.flatMap((outletMenu) =>
        outletMenu.kitchens.flatMap((kitchen) =>
          kitchen.categories.map((category) => category.name),
        ),
      ),
    ),
  );
}

function collectResults(outletMenus: OutletMenu[]) {
  return outletMenus.flatMap((outletMenu) =>
    outletMenu.kitchens.flatMap((kitchen) =>
      kitchen.categories.flatMap((category) =>
        category.menuItems.map((item) => ({
          outlet: outletMenu.outlet,
          kitchen,
          category,
          item,
        })),
      ),
    ),
  );
}

function matchesQuery(result: SearchResult, query: string) {
  const haystack = [
    result.item.name,
    result.item.description || "",
    result.kitchen.name,
    result.category.name,
    result.outlet.name,
    result.outlet.city,
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(query.toLowerCase());
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "" } = await searchParams;
  const runtime = await getRequestRuntimeConfig();
  const outlets = await fetchActiveOutlets(runtime);
  const outletMenus = (
    await Promise.all(
      outlets
        .slice(0, 6)
        .map((outlet) => fetchOutletMenu(runtime, outlet.code)),
    )
  ).filter((outletMenu): outletMenu is OutletMenu => outletMenu !== null);

  const categories = uniqueCategoryNames(outletMenus).slice(0, 8);
  const allResults = collectResults(outletMenus);
  const filteredResults = q
    ? allResults.filter((result) => matchesQuery(result, q))
    : allResults;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 md:py-10">
      <div className="grid gap-8">
        {/* Search Header */}
        <div className="grid gap-4 text-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Search our menu
            </h1>
            <p className="mt-2 text-muted-foreground">
              Find dishes across all our kitchens
            </p>
          </div>

          <form
            className="mx-auto flex w-full max-w-2xl items-center gap-2"
            action="/search"
          >
            <label className="flex h-12 flex-1 items-center gap-3 rounded-full border border-input bg-white px-5 shadow-sm">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search for a dish…"
                className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
            </label>
            <Button className="h-12 rounded-full px-6">Search</Button>
          </form>

          {q && filteredResults.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Showing {filteredResults.length}{" "}
              {filteredResults.length === 1 ? "dish" : "dishes"}
            </p>
          )}
        </div>

        {/* Category Quick Filters */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((category) => (
              <Badge
                key={category}
                variant={
                  q.toLowerCase() === category.toLowerCase()
                    ? "default"
                    : "secondary"
                }
                className="shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium"
                asChild
              >
                <Link href={`/search?q=${encodeURIComponent(category)}`}>
                  {category}
                </Link>
              </Badge>
            ))}
          </div>
        )}

        {/* Search Results */}
        {filteredResults.length === 0 ? (
          <Card className="rounded-2xl text-center">
            <CardHeader className="items-center gap-2 pb-2">
              <Search className="size-10 text-muted-foreground/40" />
              <CardTitle className="text-xl">No dishes found</CardTitle>
              <CardDescription>
                We couldn&apos;t find anything matching &ldquo;{q}&rdquo;. Try a
                different keyword or browse all dishes.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center gap-3 pt-2">
              <Button variant="outline" className="rounded-full" asChild>
                <Link href="/search">Browse all</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
            {filteredResults.map((result) => (
              <Card
                key={result.item.id}
                className="overflow-hidden rounded-xl border-neutral-200 shadow-none transition-[box-shadow,border-color] hover:border-neutral-300 hover:shadow-sm"
              >
                <div className="flex gap-3 p-3">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted ring-1 ring-black/[0.06] sm:size-[5.25rem]">
                    <img
                      src={result.item.imageUrl}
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
                        {result.item.name}
                      </CardTitle>
                      <CardDescription className="line-clamp-2 text-[0.75rem] leading-snug">
                        {result.item.description ||
                          `From ${result.kitchen.name}.`}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 p-0 pt-2">
                      <div>
                        <p className="text-sm font-black tabular-nums">
                          {formatMoney(
                            result.item.priceMinor,
                            result.item.currency,
                            runtime.market.locale,
                          )}
                        </p>
                        <p className="text-[0.65rem] text-muted-foreground">
                          {result.kitchen.name} · {result.outlet.city}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        className="h-8 shrink-0 rounded-full px-3 text-[0.7rem] font-bold"
                        asChild
                      >
                        <Link href={`/outlets/${result.outlet.code}`}>
                          View menu
                        </Link>
                      </Button>
                    </CardContent>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
