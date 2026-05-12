import { Suspense } from "react";
import Link from "next/link";
import { CalendarClock, ChevronRight, UtensilsCrossed, Zap } from "lucide-react";

import { HomeDiscoverShell } from "@/components/public/home-discover-shell";
import { HomeEntry } from "@/components/public/home-entry";
import { HomeOffersCarousel } from "@/components/public/home-offers-carousel";
import { KitchenShowcaseCard } from "@/components/public/kitchen-showcase-card";
import { Button } from "@/components/ui/button";
import { parsePublicQuickMode, type PublicQuickMode } from "@/lib/public-quick-mode";
import { fetchActiveOutlets, fetchOutletHome } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { readSelectedOutletCookie } from "@/lib/storage/selected-outlet-server";
import type { HomeOffer } from "@/lib/mocks/offers";

type ShowcaseKitchen = {
  slug: string;
  name: string;
  tagline: string;
  imageUrl: string;
};

function resolveKitchenHref(
  kitchenSlug: string,
  outlets: { code: string }[],
): string {
  const defaultOutlet = outlets[0];
  if (!defaultOutlet) return "/search";
  return `/outlets/${defaultOutlet.code}/${encodeURIComponent(kitchenSlug)}`;
}

const KITCHENS_SECTION_COPY: Record<
  PublicQuickMode,
  { badge: string; title: string; description: string; icon: "zap" | "calendar" | "utensils" }
> = {
  delivery: {
    badge: "Curated for you",
    title: "Kitchens near you",
    description:
      "Pick a virtual kitchen — each one is crafted for speed, taste, and everyday cravings.",
    icon: "zap",
  },
  "pre-order": {
    badge: "Schedule friendly",
    title: "Preorder picks",
    description:
      "Kitchens that work well for advance orders, timed prep windows, and less rush at pickup.",
    icon: "calendar",
  },
  "dine-in": {
    badge: "In venue",
    title: "Dine-in spotlight",
    description:
      "Menus tuned for eating in — sharing plates, mains that hold heat, and a relaxed pace.",
    icon: "utensils",
  },
};

type PublicHomePageProps = {
  searchParams: Promise<{ quick?: string }>;
};

function buildShowcaseFromHome(
  kitchens: { id: string; name: string; slug: string; brandLogoUrl: string | null }[],
): ShowcaseKitchen[] {
  return kitchens.slice(0, 6).map((kitchen) => ({
    slug: kitchen.slug,
    name: kitchen.name,
    tagline: "Live menu",
    imageUrl: kitchen.brandLogoUrl ?? "/images/signature-bowl.jpg",
  }));
}

function buildOffersFromHome(
  featured: { id: string; name: string; description: string | null }[],
  outletCode: string,
): HomeOffer[] {
  if (featured.length === 0) return [];
  const variants: HomeOffer["variant"][] = ["ramadan", "bogo-red", "bogo-purple"];
  return featured.slice(0, 3).map((item, idx) => ({
    key: item.id,
    variant: variants[idx % variants.length]!,
    brandName: item.name,
    tagline: idx === 0 ? "Featured" : "Picked for you",
    headline: item.description ?? "Order now",
    href: `/outlets/${outletCode}`,
  }));
}

export default async function PublicHomePage({ searchParams }: PublicHomePageProps) {
  const runtime = await getRequestRuntimeConfig();
  const outlets = await fetchActiveOutlets(runtime);
  const { quick } = await searchParams;
  const quickMode = parsePublicQuickMode(quick);
  const kitchensCopy = KITCHENS_SECTION_COPY[quickMode];

  const persistedCode = await readSelectedOutletCookie();
  const persistedOutlet = persistedCode
    ? outlets.find((entry) => entry.code === persistedCode) ?? null
    : null;
  const defaultOutletCode = persistedOutlet?.code ?? outlets[0]?.code ?? null;
  const home = defaultOutletCode
    ? await fetchOutletHome(runtime, defaultOutletCode)
    : null;

  const showcaseSource = home ? buildShowcaseFromHome(home.kitchens) : [];
  const showcaseOffset = quickMode === "delivery" ? 0 : quickMode === "pre-order" ? 2 : 4;
  const showcaseKitchens = [
    ...showcaseSource.slice(showcaseOffset),
    ...showcaseSource.slice(0, showcaseOffset),
  ];

  const offers =
    home && defaultOutletCode
      ? buildOffersFromHome(
          home.featuredItems,
          defaultOutletCode,
        )
      : [];

  const SectionIcon =
    kitchensCopy.icon === "calendar"
      ? CalendarClock
      : kitchensCopy.icon === "utensils"
        ? UtensilsCrossed
        : Zap;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-3 sm:px-6">
      <Suspense
        fallback={
          <div
            className="min-h-[22rem] rounded-2xl bg-background md:min-h-[24rem] md:rounded-[1.25rem]"
            aria-hidden
          />
        }
      >
        <HomeDiscoverShell>
          <HomeEntry
            quickMode={quickMode}
            fallbackOutletCode={outlets[0]?.code ?? null}
          />
        </HomeDiscoverShell>
      </Suspense>

      {showcaseKitchens.length > 0 ? (
        <section className="mt-7 rounded-xl border border-primary-200 bg-surface-warm sm:mt-8">
          <div className="rounded-[0.6875rem] bg-card px-4 py-5 sm:px-6 sm:py-6">
            <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0 space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-surface-warm px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-primary-800">
                  <SectionIcon className="size-3 text-primary" strokeWidth={2.5} />
                  {kitchensCopy.badge}
                </span>
                <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
                  <h2 className="text-[1.5rem] font-extrabold leading-none tracking-[-0.03em] text-primary-800 sm:text-[1.625rem]">
                    {kitchensCopy.title}
                  </h2>
                  <span className="mb-0.5 inline-flex items-center rounded-full border border-primary-200 bg-surface-warm px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-primary">
                    {showcaseKitchens.length} brands
                  </span>
                </div>
                <p className="max-w-lg text-[0.8125rem] leading-relaxed text-primary-700/90 sm:text-[0.84375rem]">
                  {kitchensCopy.description}
                </p>
              </div>

              <Button
                variant="outline"
                asChild
                className="h-10 shrink-0 gap-2 self-start rounded-full border-primary-300 bg-card px-1.5 pl-4 text-[0.8125rem] font-semibold text-primary-700 transition hover:border-primary hover:bg-surface-warm hover:text-primary-800"
              >
                <Link href="/search">
                  See all
                  <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
                    <ChevronRight className="size-4" strokeWidth={2.5} />
                  </span>
                </Link>
              </Button>
            </div>

            {/* 6 kitchens: keep ≤3 columns so rows stay balanced (e.g. 3+3, not 4+2). */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5">
              {showcaseKitchens.map((kitchen) => (
                <KitchenShowcaseCard
                  key={kitchen.slug}
                  kitchen={kitchen}
                  href={resolveKitchenHref(kitchen.slug, outlets)}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {offers.length > 0 ? <HomeOffersCarousel offers={offers} /> : null}

      {home?.banner ? (
        <section className="mt-8 pb-2 sm:mt-10" aria-label="Test banner section">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <img
              src={home.banner.imageUrl}
              alt="Outlet banner"
              className="h-44 w-full object-cover sm:h-56 md:h-64"
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
