import { notFound } from "next/navigation";

import { OutletRestaurantView } from "@/components/public/outlet-restaurant-view";
import { fetchOutletByCode, fetchOutletMenu } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type OutletMenuPageProps = {
  params: Promise<{
    outletCode: string;
  }>;
  searchParams: Promise<{
    kitchen?: string;
  }>;
};

export default async function OutletMenuPage({
  params,
  searchParams,
}: OutletMenuPageProps) {
  const { outletCode } = await params;
  const { kitchen } = await searchParams;
  const runtime = await getRequestRuntimeConfig();

  const outlet = await fetchOutletByCode(runtime, outletCode);
  if (!outlet) {
    notFound();
  }

  const outletMenu = await fetchOutletMenu(runtime, outletCode);

  if (!outletMenu) {
    notFound();
  }

  return (
    <OutletRestaurantView
      outletMenu={outletMenu}
      locale={runtime.market.locale}
      initialKitchenSlug={kitchen}
    />
  );
}
