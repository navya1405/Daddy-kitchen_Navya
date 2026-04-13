import Link from "next/link";

import {
  ArrowRight,
  ChefHat,
  Clock3,
  ShoppingCart,
  UtensilsCrossed,
} from "lucide-react";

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

type KitchenTile = {
  outlet: OutletMenu["outlet"];
  kitchen: OutletMenu["kitchens"][number];
};

type FeaturedDish = {
  outlet: OutletMenu["outlet"];
  kitchen: OutletMenu["kitchens"][number];
  category: OutletMenu["kitchens"][number]["categories"][number];
  item: OutletMenu["kitchens"][number]["categories"][number]["menuItems"][number];
};

function flattenKitchenTiles(outletMenus: OutletMenu[]) {
  return outletMenus.flatMap((outletMenu) =>
    outletMenu.kitchens.map((kitchen) => ({
      outlet: outletMenu.outlet,
      kitchen,
    })),
  );
}

function flattenFeaturedDishes(outletMenus: OutletMenu[]): FeaturedDish[] {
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

function getItemCount(tile: KitchenTile) {
  return tile.kitchen.categories.reduce(
    (sum, cat) => sum + cat.menuItems.length,
    0,
  );
}

export default async function PublicHomePage() {
  const runtime = await getRequestRuntimeConfig();
  const outlets = await fetchActiveOutlets(runtime);
  const outletMenus = (
    await Promise.all(
      outlets
        .slice(0, 4)
        .map((outlet) => fetchOutletMenu(runtime, outlet.code)),
    )
  ).filter((outletMenu): outletMenu is OutletMenu => outletMenu !== null);

  const kitchenTiles = flattenKitchenTiles(outletMenus).slice(0, 4);
  const featuredDishes = flattenFeaturedDishes(outletMenus).slice(0, 6);
  const categories = uniqueCategoryNames(outletMenus).slice(0, 8);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-orange-500 via-orange-400 to-amber-400 px-4 py-16 sm:py-20 md:py-24">
        <div className="absolute inset-y-0 right-[-6rem] w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-[-4rem] left-[-2rem] size-56 rounded-full bg-white/10" />
        <div className="relative mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-white/80">
              Fresh today
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
              Gonna Be a Good Day!
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-white/90 sm:text-lg sm:leading-8">
              Multiple kitchens, one order. Fresh meals delivered to your door
              with free delivery and 10% cashback on pickup.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                className="bg-white text-orange-600 shadow-lg hover:bg-white/90"
                asChild
              >
                <Link
                  href={outlets[0] ? `/outlets/${outlets[0].code}` : "/search"}
                >
                  Order Now
                </Link>
              </Button>
              <Button
                variant="outline"
                className="border-white/40 bg-white/10 text-white hover:bg-white/20"
                asChild
              >
                <Link href="/search">Browse Menu</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Kitchens */}
      <section className="mx-auto max-w-7xl px-4 py-12 md:py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Our Kitchens
          </h2>
          <Button variant="link" asChild>
            <Link href="/search">
              View all
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kitchenTiles.length === 0 ? (
            <p className="col-span-full rounded-2xl border border-dashed border-border px-6 py-8 text-center text-sm text-muted-foreground">
              Kitchens will appear here soon.
            </p>
          ) : (
            kitchenTiles.map((tile) => (
              <Link
                key={`${tile.outlet.code}-${tile.kitchen.id}`}
                href={`/outlets/${tile.outlet.code}`}
                className="block"
              >
                <Card className="rounded-2xl border border-border shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <CardContent className="px-5 py-5">
                    <div className="mb-4 grid size-12 place-items-center rounded-xl bg-orange-50 text-orange-500">
                      <ChefHat className="size-6" />
                    </div>
                    <p className="text-lg font-semibold text-foreground">
                      {tile.kitchen.name}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {getItemCount(tile)} items available
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Promo Banners */}
      <section className="mx-auto max-w-7xl px-4 pb-12 md:pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              label: "Ramadan Specials",
              title: "Curated evening platters",
              tone: "bg-[linear-gradient(180deg,#5a2d0c,#8f4d17)] text-white",
            },
            {
              label: "BUY 1 GET 1",
              title: "Wood Fire weekend bundle",
              tone: "bg-[linear-gradient(180deg,#7a1014,#c33a1d)] text-white",
            },
            {
              label: "Chef Drop",
              title: "Wrap Co. late-night pickup",
              tone: "bg-[linear-gradient(180deg,#462255,#6f3b83)] text-white",
            },
          ].map((promo) => (
            <article
              key={promo.title}
              className={`${promo.tone} overflow-hidden rounded-2xl px-5 py-6 shadow-lg`}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                {promo.label}
              </p>
              <h3 className="mt-3 max-w-[15rem] text-2xl font-semibold leading-tight tracking-tight">
                {promo.title}
              </h3>
              <Button
                variant="secondary"
                className="mt-6 bg-white text-foreground shadow-none"
              >
                Explore
              </Button>
            </article>
          ))}
        </div>
      </section>

      {/* Browse by Category */}
      <section className="mx-auto max-w-7xl px-4 pb-12 md:pb-16">
        <h2 className="mb-6 text-3xl font-bold tracking-tight sm:text-4xl">
          Browse by Category
        </h2>
        <div className="flex flex-wrap gap-3">
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Categories coming soon.
            </p>
          ) : (
            categories.map((category) => (
              <Link
                key={category}
                href={`/search?q=${encodeURIComponent(category)}`}
              >
                <Badge
                  variant="outline"
                  className="cursor-pointer rounded-full px-4 py-2 text-sm transition-colors hover:bg-orange-50 hover:border-orange-300"
                >
                  {category}
                </Badge>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Popular Dishes */}
      <section className="mx-auto max-w-7xl px-4 pb-12 md:pb-16">
        <h2 className="mb-8 text-3xl font-bold tracking-tight sm:text-4xl">
          Popular Dishes
        </h2>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {featuredDishes.length === 0 ? (
            <p className="col-span-full rounded-2xl border border-dashed border-border px-6 py-8 text-center text-sm text-muted-foreground">
              Featured dishes will show here soon.
            </p>
          ) : (
            featuredDishes.map((featuredDish) => (
              <Card
                key={featuredDish.item.id}
                className="rounded-2xl border border-border"
              >
                <CardHeader className="gap-2 px-5 pb-0 pt-5">
                  <CardTitle className="text-xl leading-tight">
                    {featuredDish.item.name}
                  </CardTitle>
                  <CardDescription className="line-clamp-2">
                    {featuredDish.item.description ||
                      `Fresh from ${featuredDish.kitchen.name}.`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 px-5 pt-4 pb-5">
                  <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <UtensilsCrossed className="size-3.5" />
                      {featuredDish.kitchen.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="size-3.5" />
                      20–30 min
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xl font-semibold text-foreground">
                      {formatMoney(
                        featuredDish.item.priceMinor,
                        featuredDish.item.currency,
                        runtime.market.locale,
                      )}
                    </p>
                    <Button size="sm" asChild>
                      <Link href={`/outlets/${featuredDish.outlet.code}`}>
                        <ShoppingCart className="mr-1.5 size-4" />
                        Add to Cart
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </section>

      {/* Bottom Brand Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-12 md:pb-16">
        <div className="overflow-hidden rounded-2xl bg-[#141414] px-6 py-10 text-center">
          <p className="text-[clamp(1.5rem,6vw,3.5rem)] font-extrabold uppercase tracking-[0.1em] text-white/15">
            Daddy&apos;s Cloud Kitchen
          </p>
        </div>
      </section>
    </>
  );
}
