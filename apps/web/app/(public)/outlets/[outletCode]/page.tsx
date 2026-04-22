import { notFound } from "next/navigation";

<<<<<<< HEAD
import { OutletRestaurantView } from "@/components/public/outlet-restaurant-view";
=======
import { OutletMenuExperience } from "@/components/public/outlet";
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4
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
<<<<<<< HEAD
    <OutletRestaurantView
=======
    <OutletMenuExperience
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4
      outletMenu={outletMenu}
      locale={runtime.market.locale}
    />
  );
}
