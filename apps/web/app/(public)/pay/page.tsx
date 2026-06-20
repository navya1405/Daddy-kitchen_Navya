import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PaymentStatusCard } from "@/components/public/payment-status-card";
import { Button } from "@/components/ui/button";

type PayHubPageProps = {
  searchParams?: Promise<{
    order?: string;
    status?: "processing" | "failed" | "success";
  }>;
};

export default async function PayHubPage({ searchParams }: PayHubPageProps) {
  const params = (await searchParams) ?? {};
  const orderPublicId = params.order?.trim() || null;
  const initialStatus = params.status ?? "processing";

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
          <Link href="/">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <h1 className="text-xl font-extrabold">Payment</h1>
      </div>

      <PaymentStatusCard
        orderPublicId={orderPublicId}
        initialStatus={initialStatus}
      />
    </div>
  );
}
