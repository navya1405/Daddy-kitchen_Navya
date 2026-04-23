import type { ExploreMenuItem } from "@/components/public/explore-search-client";
import { ExploreSearchClient } from "@/components/public/explore-search-client";
import {
  fetchActiveOutlets,
  fetchOutletMenu,
  type OutletMenu,
} from "@/lib/public-api";
import { parsePublicQuickMode } from "@/lib/public-quick-mode";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type ExplorePageProps = {
  searchParams: Promise<{
    q?: string;
    quick?: string;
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
  const { q = "", quick: quickRaw } = await searchParams;
  const quick = parsePublicQuickMode(quickRaw);
  const runtime = await getRequestRuntimeConfig();
  const outlets = await fetchActiveOutlets(runtime);
  const outletMenus = (
    await Promise.all(
      outlets
        .slice(0, 6)
        .map((outlet) => fetchOutletMenu(runtime, outlet.code)),
    )
  ).filter((outletMenu): outletMenu is OutletMenu => outletMenu !== null);

  const initialItems = flattenExploreItems(outletMenus);
  const initialCategories = uniqueCategoryNames(outletMenus).slice(0, 14);

  return (
    <ExploreSearchClient
      locale={runtime.market.locale}
      initialItems={initialItems}
      initialCategories={initialCategories}
      initialQuery={q}
      quickMode={quick}
    />
  );
}
