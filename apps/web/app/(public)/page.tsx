import Link from "next/link";
import { ArrowRight } from "lucide-react";

<<<<<<< HEAD
import { ChevronRight, Zap } from "lucide-react";

import { HomeHero } from "@/components/public/home-hero";
import { HomeOffersCarousel } from "@/components/public/home-offers-carousel";
import { KitchenShowcaseCard } from "@/components/public/kitchen-showcase-card";
import { Button } from "@/components/ui/button";
import { SHOWCASE_KITCHENS } from "@/lib/home-showcase";
import { fetchActiveOutlets } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

function resolveKitchenHref(
  kitchenName: string,
  outlets: { name: string; code: string }[],
): string {
  const match = outlets.find(
    (o) => o.name.toLowerCase() === kitchenName.toLowerCase(),
=======
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/page-container";
import { SectionContainer } from "@/components/layout/section-container";

import { HomeHero } from "@/components/home/home-hero";
import { CategoryGrid } from "@/components/home/category-chips";
import { KitchenGrid } from "@/components/home/kitchen-grid";
import { PopularDishes } from "@/components/home/popular-dishes";
import { PromoGrid } from "@/components/home/promo-banner";

import {
  fetchActiveOutlets,
  fetchOutletMenu,
  type OutletMenu,
} from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

// ============================================
// Data Transformation Helpers
// ============================================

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
    }))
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
        }))
      )
    )
  );
}

function uniqueCategoryNames(outletMenus: OutletMenu[]) {
  return Array.from(
    new Set(
      outletMenus.flatMap((outletMenu) =>
        outletMenu.kitchens.flatMap((kitchen) =>
          kitchen.categories.map((category) => category.name)
        )
      )
    )
  );
}

function getItemCount(tile: KitchenTile) {
  return tile.kitchen.categories.reduce(
    (sum, cat) => sum + cat.menuItems.length,
    0
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4
  );
  if (match) return `/outlets/${match.code}`;
  return `/search?q=${encodeURIComponent(kitchenName)}`;
}

// ============================================
// Static Promo Data
// ============================================

const promos = [
  {
    id: "ramadan",
    label: "Ramadan Specials",
    title: "Curated evening platters",
    subtitle: "Perfect for iftar gatherings",
    ctaText: "Explore",
    ctaHref: "/search?q=ramadan",
    theme: "ramadan" as const,
  },
  {
    id: "bogo",
    label: "BUY 1 GET 1",
    title: "Wood Fire weekend bundle",
    subtitle: "Every Friday & Saturday",
    ctaText: "Order Now",
    ctaHref: "/search?q=pizza",
    theme: "bogo" as const,
  },
  {
    id: "chef-drop",
    label: "Chef Drop",
    title: "Wrap Co. late-night pickup",
    subtitle: "Available 10PM - 2AM",
    ctaText: "See Menu",
    ctaHref: "/search?q=wraps",
    theme: "lateNight" as const,
  },
];

// ============================================
// Page Component
// ============================================

export default async function PublicHomePage() {
  const runtime = await getRequestRuntimeConfig();
  const outlets = await fetchActiveOutlets(runtime);
<<<<<<< HEAD
=======
  const outletMenus = (
    await Promise.all(
      outlets
        .slice(0, 4)
        .map((outlet) => fetchOutletMenu(runtime, outlet.code))
    )
  ).filter((outletMenu): outletMenu is OutletMenu => outletMenu !== null);

  const kitchenTiles = flattenKitchenTiles(outletMenus).slice(0, 8);
  const featuredDishes = flattenFeaturedDishes(outletMenus).slice(0, 6);
  const categories = uniqueCategoryNames(outletMenus).slice(0, 8);
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4

  // Transform data for components
  const kitchensData = kitchenTiles.map((tile) => ({
    id: `${tile.outlet.code}-${tile.kitchen.id}`,
    code: tile.outlet.code,
    name: tile.kitchen.name,
    cuisines: tile.kitchen.categories.slice(0, 2).map((c) => c.name),
    rating: 4.2 + Math.random() * 0.6, // Simulated rating
    reviewCount: Math.floor(50 + Math.random() * 200),
    minDeliveryTime: 20,
    maxDeliveryTime: 35,
    deliveryFee: 0,
    isOpen: true,
  }));

  const dishesData = featuredDishes.map((fd) => ({
    id: fd.item.id,
    name: fd.item.name,
    description: fd.item.description || `Fresh from ${fd.kitchen.name}`,
    price: fd.item.priceMinor,
    currency: fd.item.currency,
    kitchenName: fd.kitchen.name,
    outletCode: fd.outlet.code,
    deliveryTime: "20-30 min",
    isVeg: Math.random() > 0.5,
    isBestseller: Math.random() > 0.7,
  }));

  const categoriesData = categories.map((name) => ({
    name,
    itemCount: Math.floor(5 + Math.random() * 15),
  }));

  return (
<<<<<<< HEAD
    <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-5 sm:px-6">
      <HomeHero
        orderHref={
          outlets[0] ? `/outlets/${outlets[0].code}` : "/search"
        }
      />

      {/* Kitchens */}
      <section className="mt-7 rounded-xl border border-[#ffd4b8] bg-[#fffaf7] sm:mt-8">
        <div className="rounded-[0.6875rem] bg-white px-4 py-5 sm:px-6 sm:py-6">
          <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffc999] bg-[#fff3e8] px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-[#c94f00]">
                <Zap className="size-3 text-[#FF7D29]" strokeWidth={2.5} />
                Curated for you
              </span>
              <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
                <h2 className="text-[1.5rem] font-extrabold leading-none tracking-[-0.03em] text-[#9a3412] sm:text-[1.625rem]">
                  Kitchens near you
                </h2>
                <span className="mb-0.5 inline-flex items-center rounded-full border border-[#ffb885] bg-[#fff7ed] px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-[#ea580c]">
                  6 brands
                </span>
              </div>
              <p className="max-w-lg text-[0.8125rem] leading-relaxed text-[#c2410c]/90 sm:text-[0.84375rem]">
                Pick a virtual kitchen — each one is crafted for speed, taste,
                and everyday cravings.
              </p>
            </div>
            <Button
              variant="outline"
              asChild
              className="h-10 shrink-0 gap-2 self-start rounded-full border-[#ffb885] bg-white px-1.5 pl-4 text-[0.8125rem] font-semibold text-[#c2410c] transition hover:border-[#FF7D29] hover:bg-[#fff7ed] hover:text-[#9a3412]"
            >
              <Link href="/search">
                See all
                <span className="grid size-8 place-items-center rounded-full bg-[#FF7D29] text-white">
                  <ChevronRight className="size-4" strokeWidth={2.5} />
                </span>
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {SHOWCASE_KITCHENS.map((kitchen) => (
              <KitchenShowcaseCard
                key={kitchen.slug}
                kitchen={kitchen}
                href={resolveKitchenHref(kitchen.name, outlets)}
              />
            ))}
          </div>
        </div>
      </section>

      <HomeOffersCarousel />
    </div>
=======
    <>
      {/* Hero Section */}
      <HomeHero
        location="Select your location"
        categories={categories.slice(0, 5)}
      />

      {/* Active Order Banner - would be shown conditionally */}
      {/* <ActiveOrderBanner order={...} /> */}

      {/* Kitchens Section */}
      <SectionContainer className="pt-8 sm:pt-12">
        <PageContainer size="wide">
          <KitchenGrid
            kitchens={kitchensData}
            title="Kitchens Near You"
            showViewAll
            viewAllHref="/search"
          />
        </PageContainer>
      </SectionContainer>

      {/* Promotional Banners */}
      <SectionContainer className="py-8 sm:py-12">
        <PageContainer size="wide">
          <PromoGrid promos={promos} />
        </PageContainer>
      </SectionContainer>

      {/* Browse by Category */}
      <SectionContainer className="py-8 sm:py-12 bg-muted/30">
        <PageContainer size="wide">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Browse by Category
            </h2>
            <Button variant="link" asChild className="shrink-0">
              <Link href="/search">
                View all
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </div>
          <CategoryGrid categories={categoriesData} />
        </PageContainer>
      </SectionContainer>

      {/* Popular Dishes */}
      <SectionContainer className="py-8 sm:py-12">
        <PageContainer size="wide">
          <PopularDishes
            dishes={dishesData}
            title="Popular Dishes"
            showViewAll
            viewAllHref="/search"
          />
        </PageContainer>
      </SectionContainer>

      {/* Bottom Brand Banner */}
      <SectionContainer className="py-8 sm:py-12">
        <PageContainer size="wide">
          <div className="overflow-hidden rounded-2xl bg-foreground px-6 py-10 text-center">
            <p className="text-[clamp(1.5rem,6vw,3.5rem)] font-extrabold uppercase tracking-[0.1em] text-white/10">
              Daddy&apos;s Cloud Kitchen
            </p>
          </div>
        </PageContainer>
      </SectionContainer>
    </>
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4
  );
}
