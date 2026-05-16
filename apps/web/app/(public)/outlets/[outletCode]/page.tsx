import { notFound } from "next/navigation";

import { OutletKitchenListView } from "@/components/public/outlet-kitchen-list-view";
import {
  eligibleSlotsForCalendarDay,
  formatPreorderSummary,
} from "@/lib/pre-order-schedule";
import {
  fetchOutletHome,
  fetchPreorderHome,
  resolvePublicCatalogOptions,
} from "@/lib/public-api";
import { parsePublicQuickMode, publicQuickModeToUrlMode } from "@/lib/public-quick-mode";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type OutletMenuPageProps = {
  params: Promise<{
    outletCode: string;
  }>;
  searchParams: Promise<{
    kitchen?: string;
    mode?: string;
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
  const { mode, quick, orderTiming, date, slot } = await searchParams;
  const runtime = await getRequestRuntimeConfig();

  const catalogOpts = resolvePublicCatalogOptions(
    { mode, quick, orderTiming, date },
    runtime.market.timezone,
  );

  const home = catalogOpts.orderTiming === "pre_order"
    ? await fetchPreorderHome(runtime, outletCode)
    : await fetchOutletHome(runtime, outletCode, catalogOpts);

  if (!home) {
    notFound();
  }

  const quickMode = parsePublicQuickMode(mode ?? quick);
  const modeParams = new URLSearchParams();
  if (quickMode !== "delivery") {
    modeParams.set("mode", publicQuickModeToUrlMode(quickMode));
  }
  if (catalogOpts.orderTiming === "pre_order") {
    if (catalogOpts.date) modeParams.set("date", catalogOpts.date);
    if (slot) modeParams.set("slot", slot);
  }

  const preorderSummary =
    catalogOpts.date && slot &&
    eligibleSlotsForCalendarDay(catalogOpts.date, runtime.market.timezone, Date.now()).includes(slot) ?
      formatPreorderSummary(
        runtime.market.locale,
        runtime.market.timezone,
        catalogOpts.date,
        slot,
      )
    : null;

  return (
    <OutletKitchenListView
      home={home}
      locale={runtime.market.locale}
      modeQuery={modeParams.toString()}
      preorderSummary={preorderSummary}
    />
  );
}
