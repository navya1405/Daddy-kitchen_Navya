import { notFound } from "next/navigation";

import { KitchenDetailView } from "@/components/public/kitchen-detail-view";
import { fetchOutletMenu } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type KitchenMenuPageProps = {
  params: Promise<{
    outletCode: string;
    kitchenSlug: string;
  }>;
};

export default async function KitchenMenuPage({ params }: KitchenMenuPageProps) {
  const { outletCode, kitchenSlug } = await params;
  const runtime = await getRequestRuntimeConfig();
  const outletMenu = await fetchOutletMenu(runtime, outletCode);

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
