import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { CheckoutForm } from "@/components/public/checkout-form";
import { Button } from "@/components/ui/button";
import { fetchBranchMenu } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type CheckoutPageProps = {
  params: Promise<{ branchCode: string }>;
};

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { branchCode } = await params;
  const runtime = await getRequestRuntimeConfig();
  const branchMenu = await fetchBranchMenu(runtime, branchCode);

  if (!branchMenu) {
    notFound();
  }

  const apiBaseUrl = runtime.publicApiUrl + runtime.apiBasePath;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link href={`/branches/${branchCode}`}>
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Menu
        </Link>
      </Button>

      <CheckoutForm
        branchCode={branchCode}
        branchName={branchMenu.branch.name}
        locale={runtime.market.locale}
        apiBaseUrl={apiBaseUrl}
        market={runtime.market.market}
      />
    </div>
  );
}
