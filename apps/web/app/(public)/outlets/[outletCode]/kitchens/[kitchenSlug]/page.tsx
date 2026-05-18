import { notFound } from "next/navigation";

import { KitchenDetailView } from "@/components/public/kitchen-detail-view";
import { cartModeFromCatalogOptions } from "@/lib/cart-mode";
import {
  fetchKitchenMenu,
  resolvePublicCatalogOptions,
} from "@/lib/public-api";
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
  }>;
};

export default async function KitchenMenuPage({
  params,
  searchParams,
}: KitchenMenuPageProps) {
  const { outletCode, kitchenSlug } = await params;
  const { mode, quick, orderTiming, date, slot } = await searchParams;
  const runtime = await getRequestRuntimeConfig();

  const catalogOpts = resolvePublicCatalogOptions(
    { mode, quick, orderTiming, date },
    runtime.market.timezone,
  );

  const outletMenu = await fetchKitchenMenu(
    runtime,
    outletCode,
    kitchenSlug,
    catalogOpts,
  );

  if (!outletMenu) {
    notFound();
  }

  const kitchen = outletMenu.kitchens[0];

  if (!kitchen) {
    notFound();
  }

  return (
    <KitchenDetailView
      outlet={outletMenu.outlet}
      kitchen={kitchen}
      market={outletMenu.market}
      locale={runtime.market.locale}
      cartMode={cartModeFromCatalogOptions({ ...catalogOpts, slot })}
    />
  );
}
