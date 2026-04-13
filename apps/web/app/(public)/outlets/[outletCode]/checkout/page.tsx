import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { CheckoutForm } from "@/components/public/checkout-form";
import { Button } from "@/components/ui/button";
import { fetchOutletMenu } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type CheckoutPageProps = {
  params: Promise<{ outletCode: string }>;
};

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { outletCode } = await params;
  const runtime = await getRequestRuntimeConfig();
  const outletMenu = await fetchOutletMenu(runtime, outletCode);

  if (!outletMenu) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link href={`/outlets/${outletCode}`}>
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Menu
        </Link>
      </Button>

      <CheckoutForm
        outletCode={outletCode}
        outletName={outletMenu.outlet.name}
        locale={runtime.market.locale}
        market={runtime.market.market}
      />
    </div>
  );
}
