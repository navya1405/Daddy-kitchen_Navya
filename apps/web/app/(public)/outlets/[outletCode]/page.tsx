import { notFound } from "next/navigation";

import { OutletKitchenListView } from "@/components/public/outlet-kitchen-list-view";
import {
  fetchOutletHome,
  fetchOutletStatus,
  fetchPreorderHome,
  resolvePublicCatalogOptions,
} from "@/lib/public-api";
import {
  parsePublicQuickMode,
  publicQuickModeToUrlMode,
} from "@/lib/public-quick-mode";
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
    preOrderMode?: string;
  }>;
};

export default async function OutletMenuPage({
  params,
  searchParams,
}: OutletMenuPageProps) {
  const { outletCode } = await params;
  const { mode, quick, orderTiming, date, slot, preOrderMode } =
    await searchParams;
  const runtime = await getRequestRuntimeConfig();

  const catalogOpts = resolvePublicCatalogOptions(
    { mode, quick, orderTiming, date, preOrderMode },
    runtime.market.timezone,
  );
  const preorderSlot =
    catalogOpts.orderTiming === "pre_order" ? slot : undefined;

  const [home, status] = await Promise.all([
    catalogOpts.orderTiming === "pre_order"
      ? await fetchPreorderHome(runtime, outletCode, {
          ...catalogOpts,
          ...(preorderSlot ? { slot: preorderSlot } : {}),
        })
      : await fetchOutletHome(runtime, outletCode, catalogOpts),
    fetchOutletStatus(runtime, outletCode),
  ]);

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
    if (preorderSlot) modeParams.set("slot", preorderSlot);
    modeParams.set("preOrderMode", catalogOpts.preOrderMode ?? "advance");
  }

  return (
    <OutletKitchenListView
      home={home}
      availability={status?.availability ?? null}
      locale={runtime.market.locale}
      modeQuery={modeParams.toString()}
      preorderSummary={
        catalogOpts.orderTiming === "pre_order" && catalogOpts.date
          ? `${catalogOpts.date}${preorderSlot ? ` · ${preorderSlot}` : ""}`
          : null
      }
    />
  );
}
