import { notFound } from "next/navigation";

import { KitchenDetailView } from "@/components/public/kitchen-detail-view";
import {
  fetchOutletMenu,
  resolvePreorderCatalogOptions,
} from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type KitchenMenuPageProps = {
  params: Promise<{
    outletCode: string;
    kitchenSlug: string;
  }>;
  searchParams: Promise<{
    quick?: string;
    orderTiming?: string;
    date?: string;
  }>;
};

export default async function KitchenMenuPage({
  params,
  searchParams,
}: KitchenMenuPageProps) {
  const { outletCode, kitchenSlug } = await params;
  const { quick, orderTiming, date } = await searchParams;
  const runtime = await getRequestRuntimeConfig();

  const catalogOpts = resolvePreorderCatalogOptions(
    { quick, orderTiming, date },
    runtime.market.timezone,
  );

  const outletMenu = await fetchOutletMenu(
    runtime,
    outletCode,
    catalogOpts ?? {},
  );

  if (!outletMenu) {
    notFound();
  }

  const kitchen = outletMenu.kitchens.find((k) => k.slug === kitchenSlug);

  if (!kitchen) {
    notFound();
  }

  return (
    <KitchenDetailView
      outlet={outletMenu.outlet}
      kitchen={kitchen}
      market={outletMenu.market}
      locale={runtime.market.locale}
    />
  );
}
