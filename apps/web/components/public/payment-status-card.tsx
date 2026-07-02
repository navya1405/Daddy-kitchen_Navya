"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, ShieldCheck, TriangleAlert } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { isOrderFullyPaid, usePublicOrderStatus } from "@/hooks/use-public-catalog";

type PaymentStatusCardProps = {
  orderPublicId: string | null;
  initialStatus: "processing" | "failed" | "success";
};

export function PaymentStatusCard({
  orderPublicId,
  initialStatus,
}: PaymentStatusCardProps) {
  const router = useRouter();
  const orderHref = orderPublicId ? `/orders/${orderPublicId}` : "/";

  // Failed payments never reach a paid state, so don't poll for them.
  const orderStatus = usePublicOrderStatus({
    orderPublicId,
    enabled: initialStatus !== "failed",
  });

  const paid = isOrderFullyPaid(orderStatus.data);
  const status: PaymentStatusCardProps["initialStatus"] =
    initialStatus === "failed" ? "failed" : paid ? "success" : "processing";

  // Once the gateway webhook confirms payment, take the customer straight to
  // their order so they are never left on the holding screen.
  useEffect(() => {
    if (status !== "success" || !orderPublicId) {
      return;
    }

    const timer = setTimeout(() => {
      router.push(orderHref);
    }, 1500);

    return () => clearTimeout(timer);
  }, [status, orderPublicId, orderHref, router]);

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
            title: "Your payment is confirmed",
            body: "Thank you! Your payment has been confirmed and your order is on its way. Taking you to your order…",
          }
        : {
            icon: Clock,
            eyebrow: "Payment processing",
            title: "We are confirming your payment",
            body: "Your order has been placed and we are confirming your payment with the payment provider. This page will update automatically as soon as the payment is confirmed.",
          };
  const Icon = copy.icon;

  return (
    <section className="rounded-3xl border border-primary-100 bg-card p-6 text-center shadow-xs">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon
          className={`size-7${status === "processing" ? " animate-pulse" : ""}`}
        />
      </div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
        {copy.eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
        {copy.title}
      </h2>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{copy.body}</p>

      {orderPublicId ? (
        <p className="mt-5 rounded-2xl border border-primary-100 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
          Order reference: <span className="font-semibold">{orderPublicId}</span>
        </p>
      ) : null}

      <Button asChild className="mt-6 h-11 w-full rounded-2xl text-primary-foreground">
        <Link href={orderHref}>
          {orderPublicId ? "View order status" : "Back to home"}
        </Link>
      </Button>
    </section>
  );
}
