import { notFound } from "next/navigation";

import { OutletRestaurantView } from "@/components/public/outlet-restaurant-view";
import { fetchOutletMenu } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type OutletMenuPageProps = {
  params: Promise<{
    outletCode: string;
  }>;
};

export default async function OutletMenuPage({ params }: OutletMenuPageProps) {
  const { outletCode } = await params;
  const runtime = await getRequestRuntimeConfig();
  const outletMenu = await fetchOutletMenu(runtime, outletCode);

  if (!outletMenu) {
    notFound();
  }

  return (
    <OutletRestaurantView
      outletMenu={outletMenu}
      locale={runtime.market.locale}
    />
  );
}
