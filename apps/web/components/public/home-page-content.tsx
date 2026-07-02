import Link from "next/link";
import {
  CalendarClock,
  ChevronRight,
  UtensilsCrossed,
  Zap,
} from "lucide-react";

import type { PublicHomeCategoryDto, PublicMenuItemDto } from "@repo/shared";

import { HomeCategoryStrip } from "@/components/public/home-category-strip";
import { HomeDiscoverShell } from "@/components/public/home-discover-shell";
import { HomeDishRail } from "@/components/public/home-dish-rail";
import { HomeEntry } from "@/components/public/home-entry";
import { HomeFeaturedDeal } from "@/components/public/home-featured-deal";
import { HomeOffersCarousel } from "@/components/public/home-offers-carousel";
import { HomePageMotion } from "@/components/public/home-page-motion";
import { KitchenShowcaseCard } from "@/components/public/kitchen-showcase-card";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { cartModeFromQuickMode } from "@/lib/cart-mode";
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
import { resolveMenuItemHref } from "@/lib/public-menu-links";
import { readSelectedOutletCookie } from "@/lib/storage/selected-outlet-server";

type ShowcaseKitchen = {
  slug: string;
  name: string;
  tagline: string;
  logoUrl: string | null;
};

function slugifyAnchor(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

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

type HomePageContentProps = {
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
    logoUrl: kitchen.brandLogoUrl,
  }));
}

export async function HomePageContent({ searchParams }: HomePageContentProps) {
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

  const outletName = selectedOutlet?.name ?? "";
  const featuredItems = catalogHome?.featuredItems ?? [];
  const homeCategories = catalogHome?.categories ?? [];
  const allOffers = catalogHome?.offers ?? [];
  const featuredDeal = allOffers[0] ?? null;
  const carouselOffers = featuredDeal ? allOffers.slice(1) : allOffers;

  const kitchenNameById = new Map(
    (catalogHome?.kitchens ?? []).map((kitchen) => [kitchen.id, kitchen.name]),
  );
  const kitchenSlugById = new Map(
    (catalogHome?.kitchens ?? []).map((kitchen) => [kitchen.id, kitchen.slug]),
  );
  const dishRailCartMode = cartModeFromQuickMode(quickMode, {
    date: selectedPreorderDate,
    slot: selectedPreorderSlot,
    preOrderMode: selectedPreOrderMode,
  });

  const resolveItemHref = (item: PublicMenuItemDto) => {
    const kitchenSlug = kitchenSlugById.get(item.kitchenId);
    if (!kitchenSlug || !defaultOutletCode) return seeAllKitchensHref;
    return resolveMenuItemHref(
      defaultOutletCode,
      kitchenSlug,
      item.slug,
      modeQuery,
    );
  };
  const resolveCategoryHref = (category: PublicHomeCategoryDto) => {
    const base = resolveKitchenHref(
      category.kitchenSlug,
      defaultOutletCode,
      modeQuery,
    );
    const anchor = `kitchen-${slugifyAnchor(category.kitchenSlug)}-${slugifyAnchor(
      category.slug || category.name,
    )}`;
    return `${base}#${anchor}`;
  };

  return (
    <HomePageMotion>
      <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-3 sm:px-6">
      <HomeDiscoverShell>
        <HomeEntry
          quickMode={quickMode}
          fallbackOutletCode={defaultOutletCode ?? outlets[0]?.code ?? null}
          selectedPreorderDate={selectedPreorderDate}
          selectedPreorderSlot={selectedPreorderSlot}
          selectedPreOrderMode={selectedPreOrderMode}
          preorderSlots={preorderHome?.availableSlots ?? []}
          banners={catalogHome?.banners ?? []}
        />
      </HomeDiscoverShell>

      <HomeDishRail
        title="Top picks for you"
        subtitle="Crowd favourites from our kitchens - tap to add."
        items={featuredItems}
        kitchenNameById={kitchenNameById}
        outletCode={defaultOutletCode ?? ""}
        outletName={outletName}
        cartMode={dishRailCartMode}
        locale={runtime.market.locale}
        resolveItemHref={resolveItemHref}
        seeAllHref={seeAllKitchensHref}
      />

      <HomeCategoryStrip
        categories={homeCategories}
        resolveCategoryHref={resolveCategoryHref}
      />

      {showcaseKitchens.length > 0 &&
      (!isPreorder || (selectedPreorderDate && selectedPreorderSlot)) ? (
        <section className="mt-7 rounded-xl border border-primary-200 bg-surface-warm sm:mt-8">
          <div className="rounded-[0.6875rem] bg-card px-4 py-5 sm:px-6 sm:py-6">
            <div
              data-home-reveal
              className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between"
            >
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

            <div
              data-home-stagger
              className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5"
            >
              {showcaseKitchens.map((kitchen) => (
                <div key={kitchen.slug} data-home-stagger-item>
                  <KitchenShowcaseCard
                    kitchen={kitchen}
                    href={resolveKitchenHref(
                      kitchen.slug,
                      defaultOutletCode,
                      modeQuery,
                    )}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {featuredDeal ? <HomeFeaturedDeal offer={featuredDeal} /> : null}

      <HomeOffersCarousel offers={carouselOffers} />
      </div>
    </HomePageMotion>
  );
}
