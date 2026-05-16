import { notFound } from "next/navigation";

import { CheckoutForm } from "@/components/public/checkout-form";
import { fetchOutletByCode, fetchOutletStatus } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type CheckoutPageProps = {
  params: Promise<{ outletCode: string }>;
};

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { outletCode } = await params;
  const runtime = await getRequestRuntimeConfig();
  const [outlet, status] = await Promise.all([
    fetchOutletByCode(runtime, outletCode),
    fetchOutletStatus(runtime, outletCode),
  ]);

  if (!outlet || !status?.active) {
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
