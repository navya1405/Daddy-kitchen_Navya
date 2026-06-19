import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CalendarClock,
  ChevronRight,
  UtensilsCrossed,
  Zap,
} from "lucide-react";

import { HomeDiscoverShell } from "@/components/public/home-discover-shell";
import { HomeEntry } from "@/components/public/home-entry";
import { HomeOffersCarousel } from "@/components/public/home-offers-carousel";
import { KitchenShowcaseCard } from "@/components/public/kitchen-showcase-card";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import {
  parsePublicQuickMode,
  publicQuickModeToUrlMode,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";
import { isValidPreorderDateParam } from "@/lib/pre-order-schedule";
import {
  fetchActiveOutlets,
  fetchOutletHome,
  fetchPreorderHome,
  resolvePublicCatalogOptions,
  type FetchOutletHomeOptions,
} from "@/lib/public-api";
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
  outletCode: string | null,
  modeQuery: string,
): string {
  if (!outletCode) return "/search";
  const qs = modeQuery ? `?${modeQuery}` : "";
  return `/outlets/${outletCode}/kitchens/${encodeURIComponent(kitchenSlug)}${qs}`;
}

function buildModeQuery(
  quickMode: PublicQuickMode,
  selection?: {
    date: string | null;
    slot: string | null;
    preOrderMode: "advance" | "pay_later";
  },
) {
  const params = new URLSearchParams();
  if (quickMode !== "delivery") {
    params.set("mode", publicQuickModeToUrlMode(quickMode));
  }
  if (quickMode === "pre-order" && selection?.date) {
    params.set("date", selection.date);
    if (selection.slot) params.set("slot", selection.slot);
    params.set("preOrderMode", selection.preOrderMode);
  }
  return params.toString();
}

const KITCHENS_SECTION_COPY: Record<
  PublicQuickMode,
  { badge: string; title: string; icon: "zap" | "calendar" | "utensils" }
> = {
  delivery: {
    badge: "For you",
    title: "Kitchens",
    icon: "zap",
  },
  "pre-order": {
    badge: "Preorder",
    title: "Kitchens",
    icon: "calendar",
  },
  "take-away": {
    badge: "Pickup",
    title: "Kitchens",
    icon: "utensils",
  },
};

type PublicHomePageProps = {
  searchParams: Promise<{
    quick?: string;
    mode?: string;
    orderTiming?: string;
    date?: string;
    slot?: string;
    preOrderMode?: string;
  }>;
};

function buildShowcaseFromHome(
  kitchens: {
    id: string;
    name: string;
    slug: string;
    brandLogoUrl: string | null;
  }[],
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
  const variants: HomeOffer["variant"][] = [
    "ramadan",
    "bogo-red",
    "bogo-purple",
  ];
  return featured.slice(0, 3).map((item, idx) => ({
    key: item.id,
    variant: variants[idx % variants.length]!,
    brandName: item.name,
    tagline: idx === 0 ? "Featured" : "Picked for you",
    headline: item.description ?? "Order now",
    href: `/outlets/${outletCode}`,
  }));
}

export default async function PublicHomePage({
  searchParams,
}: PublicHomePageProps) {
  const [runtime, raw, persistedCode] = await Promise.all([
    getRequestRuntimeConfig(),
    searchParams,
    readSelectedOutletCookie(),
  ]);
  const quickMode = parsePublicQuickMode(raw.mode ?? raw.quick);
  const isPreorder = quickMode === "pre-order";
  const selectedPreorderDate =
    isPreorder &&
    raw.date &&
    isValidPreorderDateParam(raw.date, runtime.market.timezone, Date.now())
      ? raw.date
      : null;
  const selectedPreorderSlot =
    isPreorder && selectedPreorderDate ? raw.slot?.trim() || null : null;
  const selectedPreOrderMode =
    raw.preOrderMode === "pay_later" ? "pay_later" : "advance";

  const catalogOptions: FetchOutletHomeOptions =
    quickMode === "pre-order"
      ? {
          orderTiming: "pre_order",
          preOrderMode: selectedPreOrderMode,
          ...(selectedPreorderDate ? { date: selectedPreorderDate } : {}),
          ...(selectedPreorderSlot ? { slot: selectedPreorderSlot } : {}),
        }
      : resolvePublicCatalogOptions(
          { mode: raw.mode, quick: raw.quick, orderTiming: raw.orderTiming },
          runtime.market.timezone,
        );
  const kitchensCopy = KITCHENS_SECTION_COPY[quickMode];

  const outletsPromise = fetchActiveOutlets(runtime);
  const preorderHomePromise =
    persistedCode && isPreorder
      ? fetchPreorderHome(runtime, persistedCode, catalogOptions)
      : Promise.resolve(null);
  const catalogHomePromise =
    persistedCode && !isPreorder
      ? fetchOutletHome(runtime, persistedCode, catalogOptions)
      : Promise.resolve(null);
  const [outlets, preorderHomeCandidate, catalogHomeCandidate] =
    await Promise.all([
      outletsPromise,
      preorderHomePromise,
      catalogHomePromise,
    ]);
  const selectedOutlet = persistedCode
    ? (outlets.find((outlet) => outlet.code === persistedCode) ?? null)
    : null;
  const defaultOutletCode = selectedOutlet?.code ?? null;

  const preorderHome =
    defaultOutletCode && isPreorder ? preorderHomeCandidate : null;
  const catalogHome =
    defaultOutletCode && !isPreorder ? catalogHomeCandidate : null;
  const home = preorderHome ?? catalogHome;

  if (defaultOutletCode && !home) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 pb-12 pt-10 sm:px-6">
        <PageStatusPanel
          title="We couldn't load the homepage"
          description="Something went wrong reaching our kitchens. Please refresh the page or try again shortly."
        />
      </div>
    );
  }

  const showcaseSource = home ? buildShowcaseFromHome(home.kitchens) : [];
  const showcaseOffset =
    quickMode === "delivery" ? 0 : quickMode === "pre-order" ? 2 : 4;
  const showcaseKitchens = [
    ...showcaseSource.slice(showcaseOffset),
    ...showcaseSource.slice(0, showcaseOffset),
  ];

  const offers =
    catalogHome && defaultOutletCode
      ? buildOffersFromHome(catalogHome.featuredItems, defaultOutletCode)
      : [];

  const modeQuery = buildModeQuery(quickMode, {
    date: selectedPreorderDate,
    slot: selectedPreorderSlot,
    preOrderMode: selectedPreOrderMode,
  });

  const seeAllKitchensHref = defaultOutletCode
    ? `/outlets/${encodeURIComponent(defaultOutletCode)}${modeQuery ? `?${modeQuery}` : ""}`
    : "/search";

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
            fallbackOutletCode={defaultOutletCode ?? outlets[0]?.code ?? null}
            selectedPreorderDate={selectedPreorderDate}
            selectedPreorderSlot={selectedPreorderSlot}
            selectedPreOrderMode={selectedPreOrderMode}
            preorderSlots={preorderHome?.availableSlots ?? []}
          />
        </HomeDiscoverShell>
      </Suspense>

      {showcaseKitchens.length > 0 &&
      (!isPreorder || (selectedPreorderDate && selectedPreorderSlot)) ? (
        <section className="mt-7 rounded-xl border border-primary-200 bg-surface-warm sm:mt-8">
          <div className="rounded-[0.6875rem] bg-card px-4 py-5 sm:px-6 sm:py-6">
            <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0 space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-surface-warm px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-[0.2em] text-primary-800">
                  <SectionIcon
                    className="size-3 text-primary"
                    strokeWidth={2.5}
                  />
                  {kitchensCopy.badge}
                </span>
                <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
                  <h2 className="text-[1.5rem] font-extrabold leading-none tracking-[-0.03em] text-primary-800 sm:text-[1.625rem]">
                    {kitchensCopy.title}
                  </h2>
                  <span className="mb-0.5 inline-flex items-center rounded-full border border-primary-200 bg-surface-warm px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-primary">
                    {showcaseKitchens.length}
                  </span>
                </div>
              </div>

              <Link
                href={seeAllKitchensHref}
                className="inline-flex h-10 shrink-0 items-center gap-2 self-start rounded-full border border-primary-300 bg-card pl-4 pr-1.5 text-[0.8125rem] font-semibold text-primary-700 transition hover:border-primary hover:bg-surface-warm hover:text-primary-800"
              >
                See all
                <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
                  <ChevronRight className="size-4" strokeWidth={2.5} />
                </span>
              </Link>
            </div>

            {/* 6 kitchens: keep ≤3 columns so rows stay balanced (e.g. 3+3, not 4+2). */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5">
              {showcaseKitchens.map((kitchen) => (
                <KitchenShowcaseCard
                  key={kitchen.slug}
                  kitchen={kitchen}
                  href={resolveKitchenHref(
                    kitchen.slug,
                    defaultOutletCode,
                    modeQuery,
                  )}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {offers.length > 0 ? <HomeOffersCarousel offers={offers} /> : null}

      {catalogHome?.banner ? (
        <section
          className="mt-8 pb-2 sm:mt-10"
          aria-label="Test banner section"
        >
          <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:h-56 md:h-64">
            <Image
              src={catalogHome.banner.imageUrl}
              alt="Outlet banner"
              fill
              sizes="100vw"
              className="object-cover"
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
