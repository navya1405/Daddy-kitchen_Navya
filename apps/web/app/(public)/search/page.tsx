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
  fetchActiveBranches,
  fetchBranchMenu,
  type BranchMenu,
} from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type SearchPageProps = {
  searchParams: Promise<{
    q?: string;
  }>;
};

type SearchResult = {
  branch: BranchMenu["branch"];
  kitchen: BranchMenu["kitchens"][number];
  category: BranchMenu["kitchens"][number]["categories"][number];
  item: BranchMenu["kitchens"][number]["categories"][number]["menuItems"][number];
};

function uniqueCategoryNames(branchMenus: BranchMenu[]) {
  return Array.from(
    new Set(
      branchMenus.flatMap((branchMenu) =>
        branchMenu.kitchens.flatMap((kitchen) =>
          kitchen.categories.map((category) => category.name),
        ),
      ),
    ),
  );
}

function collectResults(branchMenus: BranchMenu[]) {
  return branchMenus.flatMap((branchMenu) =>
    branchMenu.kitchens.flatMap((kitchen) =>
      kitchen.categories.flatMap((category) =>
        category.menuItems.map((item) => ({
          branch: branchMenu.branch,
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
    result.branch.name,
    result.branch.city,
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(query.toLowerCase());
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "" } = await searchParams;
  const runtime = await getRequestRuntimeConfig();
  const branches = await fetchActiveBranches(runtime);
  const branchMenus = (
    await Promise.all(
      branches
        .slice(0, 6)
        .map((branch) => fetchBranchMenu(runtime, branch.code)),
    )
  ).filter((branchMenu): branchMenu is BranchMenu => branchMenu !== null);

  const categories = uniqueCategoryNames(branchMenus).slice(0, 8);
  const allResults = collectResults(branchMenus);
  const filteredResults = q
    ? allResults.filter((result) => matchesQuery(result, q))
    : allResults;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-10">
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
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredResults.map((result) => (
              <Card
                key={result.item.id}
                className="rounded-2xl shadow-sm transition-shadow hover:shadow-md"
              >
                <CardHeader className="gap-1 pb-2">
                  <CardTitle className="text-lg leading-snug">
                    {result.item.name}
                  </CardTitle>
                  <CardDescription className="line-clamp-2 text-sm">
                    {result.item.description ||
                      `A delicious pick from ${result.kitchen.name}.`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-end justify-between gap-4 pt-0">
                  <div>
                    <p className="text-lg font-semibold">
                      {formatMoney(
                        result.item.priceMinor,
                        result.item.currency,
                        runtime.market.locale,
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      from {result.kitchen.name}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="shrink-0 rounded-full"
                    asChild
                  >
                    <Link href={`/branches/${result.branch.code}`}>
                      View Menu
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
