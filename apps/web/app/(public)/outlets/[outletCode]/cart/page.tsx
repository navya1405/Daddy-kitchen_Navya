import { notFound } from "next/navigation";

import { OutletCartView } from "@/components/public/outlet-cart-view";
import {
  fetchOutletMenu,
  resolvePreorderCatalogOptions,
} from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type OutletCartPageProps = {
  params: Promise<{ outletCode: string }>;
  searchParams: Promise<{
    quick?: string;
    orderTiming?: string;
    date?: string;
  }>;
};

export default async function OutletCartPage({
  params,
  searchParams,
}: OutletCartPageProps) {
  const { outletCode } = await params;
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

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <OutletCartView
        outletCode={outletCode}
        outletName={outletMenu.outlet.name}
        locale={runtime.market.locale}
        market={runtime.market.market}
      />
    </div>
  );
}
