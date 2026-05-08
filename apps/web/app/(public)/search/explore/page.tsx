import { Suspense } from "react";

import type { ExploreMenuItem } from "@/components/public/explore-search-client";
import { ExploreSearchClient } from "@/components/public/explore-search-client";
import {
  eligibleSlotsForCalendarDay,
  formatPreorderSummary,
  preorderUrlSearchParams,
} from "@/lib/pre-order-schedule";
import {
  fetchActiveOutlets,
  fetchOutletMenu,
  resolvePreorderCatalogOptions,
  type OutletMenu,
} from "@/lib/public-api";
import { parsePublicQuickMode } from "@/lib/public-quick-mode";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type ExplorePageProps = {
  searchParams: Promise<{
    q?: string;
    quick?: string;
    orderTiming?: string;
    date?: string;
    slot?: string;
  }>;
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

function flattenExploreItems(outletMenus: OutletMenu[]): ExploreMenuItem[] {
  return outletMenus.flatMap((outletMenu) =>
    outletMenu.kitchens.flatMap((kitchen) =>
      kitchen.categories.flatMap((category) =>
        category.menuItems.map((item) => ({
          id: `${outletMenu.outlet.code}-${kitchen.id}-${item.id}`,
          outletCode: outletMenu.outlet.code,
          outletName: outletMenu.outlet.name,
          outletCity: outletMenu.outlet.city,
          kitchenName: kitchen.name,
          kitchenSlug: kitchen.slug,
          categoryName: category.name,
          itemId: item.id,
          itemName: item.name,
          itemDescription: item.description,
          itemImageUrl: item.imageUrl,
          priceMinor: item.priceMinor,
          currency: item.currency,
        })),
      ),
    ),
  );
}

export default async function ExploreSearchPage({
  searchParams,
}: ExplorePageProps) {
  const raw = await searchParams;
  const { q = "", quick: quickRaw, orderTiming, date, slot } = raw;
  const quick = parsePublicQuickMode(quickRaw);
  const runtime = await getRequestRuntimeConfig();
  const catalogOpts = resolvePreorderCatalogOptions(
    { quick: quickRaw, orderTiming, date },
    runtime.market.timezone,
  );

  const outlets = await fetchActiveOutlets(runtime);
  const outletMenus = (
    await Promise.all(
      outlets
        .slice(0, 6)
        .map((outlet) =>
          fetchOutletMenu(runtime, outlet.code, catalogOpts ?? {}),
        ),
    )
  ).filter((outletMenu): outletMenu is OutletMenu => outletMenu !== null);

  const initialItems = flattenExploreItems(outletMenus);
  const initialCategories = uniqueCategoryNames(outletMenus).slice(0, 14);

  const outletQuerySuffix =
    catalogOpts?.date ?
      preorderUrlSearchParams({ date: catalogOpts.date, slot: slot ?? null })
    : "";

  const preorderScheduleLine =
    catalogOpts?.date &&
    slot &&
    eligibleSlotsForCalendarDay(
      catalogOpts.date,
      runtime.market.timezone,
      Date.now(),
    ).includes(slot) ?
      formatPreorderSummary(
        runtime.market.locale,
        runtime.market.timezone,
        catalogOpts.date,
        slot,
      )
    : null;

  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100dvh-8rem)] animate-pulse bg-background" />
      }
    >
      <ExploreSearchClient
        locale={runtime.market.locale}
        initialItems={initialItems}
        initialCategories={initialCategories}
        initialQuery={q}
        quickMode={quick}
        outletQuerySuffix={outletQuerySuffix}
        preorderScheduleLine={preorderScheduleLine}
      />
    </Suspense>
  );
}
