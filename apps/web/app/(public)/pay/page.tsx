import Link from "next/link";
import { ArrowLeft, Clock, ShieldCheck, TriangleAlert } from "lucide-react";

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
  const status = params.status ?? "processing";
  const orderHref = orderPublicId ? `/orders/${orderPublicId}` : "/";
  const copy =
    status === "failed"
      ? {
          icon: TriangleAlert,
          eyebrow: "Payment failed",
          title: "Your payment was not completed",
          body: "No successful payment has been confirmed. You can return to the order page and try again if payment is still required.",
        }
      : status === "success"
        ? {
            icon: ShieldCheck,
            eyebrow: "Payment received",
            title: "Payment confirmation is on its way",
            body: "Stripe has accepted the payment. The order page is updated by backend webhook confirmation, so it may show processing briefly.",
          }
        : {
            icon: Clock,
            eyebrow: "Payment processing",
            title: "We are confirming your payment",
            body: "Your order has been placed and Stripe is confirming the payment. We will not mark it paid until the backend receives Stripe's webhook.",
          };
  const Icon = copy.icon;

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

      <section className="rounded-3xl border border-primary-100 bg-card p-6 text-center shadow-xs">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon className="size-7" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          {copy.eyebrow}
        </p>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
          {copy.title}
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {copy.body}
        </p>

        {orderPublicId ? (
          <p className="mt-5 rounded-2xl border border-primary-100 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
            Order reference: <span className="font-semibold">{orderPublicId}</span>
          </p>
        ) : null}

        <Button asChild className="mt-6 h-11 w-full rounded-2xl">
          <Link href={orderHref}>
            {orderPublicId ? "View order status" : "Back to home"}
          </Link>
        </Button>
      </section>
    </div>
  );
}
