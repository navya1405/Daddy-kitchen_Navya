import { notFound } from "next/navigation";

import { OutletKitchenListView } from "@/components/public/outlet-kitchen-list-view";
import {
  fetchOutletHome,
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
  }>;
};

export default async function OutletMenuPage({
  params,
  searchParams,
}: OutletMenuPageProps) {
  const { outletCode } = await params;
  const { mode, quick, orderTiming, date } = await searchParams;
  const runtime = await getRequestRuntimeConfig();

  const catalogOpts = resolvePublicCatalogOptions(
    { mode, quick, orderTiming, date },
    runtime.market.timezone,
  );

  const home =
    catalogOpts.orderTiming === "pre_order"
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

  return (
    <OutletKitchenListView
      home={home}
      locale={runtime.market.locale}
      modeQuery={modeParams.toString()}
      preorderSummary={null}
    />
  );
}
