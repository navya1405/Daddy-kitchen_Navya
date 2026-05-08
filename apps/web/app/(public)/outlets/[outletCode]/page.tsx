import { notFound } from "next/navigation";

import { OutletRestaurantView } from "@/components/public/outlet-restaurant-view";
import {
  eligibleSlotsForCalendarDay,
  formatPreorderSummary,
} from "@/lib/pre-order-schedule";
import {
  fetchOutletByCode,
  fetchOutletMenu,
  resolvePreorderCatalogOptions,
} from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type OutletMenuPageProps = {
  params: Promise<{
    outletCode: string;
  }>;
  searchParams: Promise<{
    kitchen?: string;
    quick?: string;
    orderTiming?: string;
    date?: string;
    slot?: string;
  }>;
};

export default async function OutletMenuPage({
  params,
  searchParams,
}: OutletMenuPageProps) {
  const { outletCode } = await params;
  const { kitchen, quick, orderTiming, date, slot } = await searchParams;
  const runtime = await getRequestRuntimeConfig();

  const outlet = await fetchOutletByCode(runtime, outletCode);
  if (!outlet) {
    notFound();
  }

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

  const preorderSummary =
    catalogOpts?.date && slot &&
    eligibleSlotsForCalendarDay(catalogOpts.date, runtime.market.timezone, Date.now()).includes(slot) ?
      formatPreorderSummary(
        runtime.market.locale,
        runtime.market.timezone,
        catalogOpts.date,
        slot,
      )
    : null;

  return (
    <OutletRestaurantView
      outletMenu={outletMenu}
      locale={runtime.market.locale}
      initialKitchenSlug={kitchen}
      preorderSummary={preorderSummary}
    />
  );
}
