"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, ShieldCheck, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { usePublicOnlineOrderPaymentStatus } from "@/hooks/use-public-catalog";
import { useClearCart } from "@/stores/cart";

const paymentHoldTimeoutMs = 4 * 60 * 1000;

type PaymentStatusCardProps = {
  paymentId: string | null;
  initialStatus: "processing" | "failed" | "success";
};

export function PaymentStatusCard({
  paymentId,
  initialStatus,
}: PaymentStatusCardProps) {
  const router = useRouter();
  const clearCart = useClearCart();
  const paymentStatus = usePublicOnlineOrderPaymentStatus({
    paymentId,
    enabled: initialStatus !== "failed",
  });
  const orderPublicId = paymentStatus.data?.orderPublicId ?? null;
  const orderHref = orderPublicId ? `/orders/${orderPublicId}` : "/";
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (initialStatus === "failed") return;

    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, paymentHoldTimeoutMs);

    return () => window.clearTimeout(timer);
  }, [initialStatus]);

  const settled = paymentStatus.data?.status === "completed" && orderPublicId;
  const failed =
    initialStatus === "failed" || paymentStatus.data?.status === "failed";
  const status: PaymentStatusCardProps["initialStatus"] =
    failed ? "failed" : settled ? "success" : "processing";

  // Once the gateway webhook confirms payment, clear the cart and take the
  // customer straight to their order so they are never left on the holding
  // screen. This is the single reliable "payment confirmed" point — it covers
  // 3D Secure / redirect payments, where the checkout page never runs its own
  // clear because Stripe navigated the browser away mid-confirmation.
  useEffect(() => {
    if (status !== "success" || !orderPublicId) {
      return;
    }

    clearCart();

    const timer = setTimeout(() => {
      router.push(orderHref);
    }, 1500);

    return () => clearTimeout(timer);
  }, [status, orderPublicId, orderHref, router, clearCart]);

  const copy =
    status === "failed"
      ? {
          icon: TriangleAlert,
          eyebrow: "Payment failed",
          title: "Your payment was not completed",
          body:
            paymentStatus.data?.failureMessage ??
            "No successful payment has been confirmed. You can return to the menu and try again.",
        }
      : status === "success"
        ? {
            icon: ShieldCheck,
            eyebrow: "Payment received",
            title: "Your payment is confirmed",
            body: "Thank you! Your payment has been confirmed and your order is on its way. Taking you to your order…",
          }
        : timedOut
          ? {
              icon: Clock,
              eyebrow: "Still checking",
              title: "Payment confirmation is taking longer",
              body: "We are still waiting for Stripe to confirm the payment. Keep this page open; we will move you to the order as soon as it clears.",
            }
        : {
            icon: Clock,
            eyebrow: "Payment processing",
            title: "We are confirming your payment",
            body: "Please stay on this page while Stripe confirms the payment. Your order will be placed only after payment is received.",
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
      ) : paymentId ? (
        <p className="mt-5 rounded-2xl border border-primary-100 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
          Payment reference: <span className="font-semibold">{paymentId}</span>
        </p>
      ) : null}

      {status === "success" || status === "failed" || !paymentId ? (
        <Button asChild className="mt-6 h-11 w-full rounded-2xl">
          <Link href={status === "success" ? orderHref : "/"}>
            {status === "success" ? "View order status" : "Back to menu"}
          </Link>
        </Button>
      ) : null}
    </section>
  );
}
