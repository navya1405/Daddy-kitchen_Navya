import { notFound } from "next/navigation";

import { CheckoutForm } from "@/components/public/checkout-form";
import { fetchOutletByCode } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type CheckoutPageProps = {
  params: Promise<{ outletCode: string }>;
};

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { outletCode } = await params;
  const runtime = await getRequestRuntimeConfig();
  const outlet = await fetchOutletByCode(runtime, outletCode);

  if (!outlet) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <CheckoutForm
        outletCode={outletCode}
        outletName={outlet.name}
        locale={runtime.market.locale}
        market={runtime.market.market}
      />
    </div>
  );
}
