import { notFound } from "next/navigation";

import { KitchenDetailView } from "@/components/public/kitchen-detail-view";
import { cartModeFromCatalogOptions } from "@/lib/cart-mode";
import { buildPublicModeQuery } from "@/lib/public-menu-links";
import {
  fetchKitchenMenu,
  fetchOutletStatus,
  resolvePublicCatalogOptions,
} from "@/lib/public-api";
import {
  parsePublicQuickMode,
} from "@/lib/public-quick-mode";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type KitchenMenuPageProps = {
  params: Promise<{
    outletCode: string;
    kitchenSlug: string;
  }>;
  searchParams: Promise<{
    mode?: string;
    quick?: string;
    orderTiming?: string;
    date?: string;
    slot?: string;
    preOrderMode?: string;
  }>;
};

export default async function KitchenMenuPage({
  params,
  searchParams,
}: KitchenMenuPageProps) {
  const { outletCode, kitchenSlug } = await params;
  const { mode, quick, orderTiming, date, slot, preOrderMode } =
    await searchParams;
  const runtime = await getRequestRuntimeConfig();

  const catalogOpts = resolvePublicCatalogOptions(
    { mode, quick, orderTiming, date, preOrderMode },
    runtime.market.timezone,
  );
  const preorderSlot =
    catalogOpts.orderTiming === "pre_order" ? slot : undefined;

  const [outletMenu, status] = await Promise.all([fetchKitchenMenu(
    runtime,
    outletCode,
    kitchenSlug,
    {
      ...catalogOpts,
      ...(preorderSlot ? { slot: preorderSlot } : {}),
    },
  ), fetchOutletStatus(runtime, outletCode)]);

  if (!outletMenu) {
    notFound();
  }

  const kitchen = outletMenu.kitchens[0];

  if (!kitchen) {
    notFound();
  }

  const modeQuery = buildPublicModeQuery(parsePublicQuickMode(mode ?? quick), {
    ...catalogOpts,
    slot: preorderSlot,
  });
  const allKitchensHref = `/outlets/${encodeURIComponent(outletCode)}${modeQuery ? `?${modeQuery}` : ""}`;

  return (
    <KitchenDetailView
      outlet={outletMenu.outlet}
      kitchen={kitchen}
      market={outletMenu.market}
      locale={runtime.market.locale}
      cartMode={cartModeFromCatalogOptions({
        ...catalogOpts,
        slot: preorderSlot,
      })}
      allKitchensHref={allKitchensHref}
      availability={status?.availability ?? null}
    />
  );
}
