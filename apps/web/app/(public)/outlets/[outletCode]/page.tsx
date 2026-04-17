import { notFound } from "next/navigation";

import { OutletMenuExperience } from "@/components/public/outlet";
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
    <OutletMenuExperience
      outletMenu={outletMenu}
      locale={runtime.market.locale}
    />
  );
}
