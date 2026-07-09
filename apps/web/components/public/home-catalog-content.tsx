import Link from "next/link";
import {
  CalendarClock,
  ChevronRight,
  UtensilsCrossed,
  Zap,
} from "lucide-react";

import type { PublicHomeCategoryDto, PublicMenuItemDto } from "@repo/shared";

import { HomeCategoryStrip } from "@/components/public/home-category-strip";
import { HomeCatalogMotionReady } from "@/components/public/home-catalog-motion-ready";
import { HomeDishRail } from "@/components/public/home-dish-rail";
import { HomeFeaturedDeal } from "@/components/public/home-featured-deal";
import { HomeOffersCarousel } from "@/components/public/home-offers-carousel";
import { KitchenShowcaseCard } from "@/components/public/kitchen-showcase-card";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { cartModeFromQuickMode } from "@/lib/cart-mode";
import { loadHomeCatalogData, type HomeSearchParams } from "@/lib/home-page-data";
import {
  publicQuickModeToUrlMode,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";
import { resolveMenuItemHref } from "@/lib/public-menu-links";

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

type HomeCatalogContentProps = {
  searchParams: Promise<HomeSearchParams>;
};

export async function HomeCatalogContent({
  searchParams,
}: HomeCatalogContentProps) {
  const data = await loadHomeCatalogData(searchParams);
  const {
    runtime,
    quickMode,
    isPreorder,
    defaultOutletCode,
    outletName,
    selectedPreorderDate,
    selectedPreorderSlot,
    selectedPreOrderMode,
    catalogHome,
    home,
  } = data;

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

  const kitchensCopy = KITCHENS_SECTION_COPY[quickMode];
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
    <>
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
      <HomeCatalogMotionReady />
    </>
  );
}
