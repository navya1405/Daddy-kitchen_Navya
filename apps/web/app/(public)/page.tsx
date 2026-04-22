import Link from "next/link";
import { ArrowRight } from "lucide-react";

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

type PublicHomePageProps = {
  searchParams: Promise<{
    outlet?: string;
  }>;
};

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

export default async function PublicHomePage({
  searchParams,
}: PublicHomePageProps) {
  const { outlet: selectedOutletCodeParam } = await searchParams;
  const runtime = await getRequestRuntimeConfig();
  const outlets = await fetchActiveOutlets(runtime);
  const selectedOutlet =
    outlets.find((outlet) => outlet.code === selectedOutletCodeParam) ??
    outlets[0] ??
    null;
  const outletMenus = (
    await Promise.all(
      (selectedOutlet ? [selectedOutlet] : []).map((outlet) =>
        fetchOutletMenu(runtime, outlet.code),
      ),
    )
  ).filter((outletMenu): outletMenu is OutletMenu => outletMenu !== null);

  const kitchenTiles = flattenKitchenTiles(outletMenus).slice(0, 8);
  const featuredDishes = flattenFeaturedDishes(outletMenus).slice(0, 6);
  const categories = uniqueCategoryNames(outletMenus).slice(0, 8);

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
    <>
      {/* Hero Section */}
      <HomeHero
        location={selectedOutlet?.name ?? "Select your location"}
        outlets={outlets.map((outlet) => ({
          code: outlet.code,
          name: outlet.name,
          city: outlet.city,
          address: outlet.address,
        }))}
        selectedOutletCode={selectedOutlet?.code ?? null}
        categories={categories.slice(0, 5)}
      />

      {/* Active Order Banner - would be shown conditionally */}
      {/* <ActiveOrderBanner order={...} /> */}

      {/* Kitchens Section */}
      <SectionContainer className="pt-8 sm:pt-12">
        <PageContainer size="wide">
          <KitchenGrid
            kitchens={kitchensData}
            title={
              selectedOutlet ? `Kitchens in ${selectedOutlet.name}` : "Kitchens Near You"
            }
            showViewAll
            viewAllHref={
              selectedOutlet
                ? `/outlets/${selectedOutlet.code}`
                : "/search"
            }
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
            title={
              selectedOutlet
                ? `Popular in ${selectedOutlet.name}`
                : "Popular Dishes"
            }
            showViewAll
            viewAllHref={
              selectedOutlet
                ? `/outlets/${selectedOutlet.code}`
                : "/search"
            }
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
  );
}
