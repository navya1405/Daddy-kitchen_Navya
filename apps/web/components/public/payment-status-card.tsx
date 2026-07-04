"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { Clock, ShieldCheck, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";

import {
  StripePaymentPanel,
  stripeElementsOptions,
} from "@/components/public/stripe-payment-panel";
import { Button } from "@/components/ui/button";
import {
  usePublicOnlineOrderPaymentRetry,
  usePublicOnlineOrderPaymentStatus,
  usePublicOnlineOrderPlaceAsHandoff,
} from "@/hooks/use-public-catalog";
import { useRuntime } from "@/providers/runtime-provider";
import { useClearCart } from "@/stores/cart";

const paymentHoldTimeoutMs = 4 * 60 * 1000;

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripePublishableKey
  ? loadStripe(stripePublishableKey)
  : null;

const localeForMarket: Record<string, string> = {
  UK: "en-GB",
  IN: "en-IN",
};

type PaymentStatusCardProps = {
  paymentId: string | null;
  initialStatus: "processing" | "failed" | "success";
};

export function PaymentStatusCard({
  paymentId,
  initialStatus,
}: PaymentStatusCardProps) {
  const router = useRouter();
  const runtime = useRuntime();
  const clearCart = useClearCart();
  const paymentStatus = usePublicOnlineOrderPaymentStatus({ paymentId });
  const retryPayment = usePublicOnlineOrderPaymentRetry();
  const placeAsHandoff = usePublicOnlineOrderPlaceAsHandoff();
  const orderPublicId = paymentStatus.data?.orderPublicId ?? null;
  const orderHref = orderPublicId ? `/orders/${orderPublicId}` : "/";
  const [timedOut, setTimedOut] = useState(false);
  // A fresh intent from "Pay again"; mounting it swaps in a new Stripe panel.
  const [retryIntent, setRetryIntent] = useState<{
    paymentId: string;
    clientSecret: string;
  } | null>(null);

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

  const handoffMethod = paymentStatus.data?.handoffMethod ?? null;
  const amountMinor = paymentStatus.data?.amountMinor ?? 0;
  const currencyCode = paymentStatus.data?.currencyCode ?? "";
  const locale = localeForMarket[runtime.market] ?? "en-GB";

  function handleRetry() {
    if (!paymentId || retryPayment.isPending) return;

    retryPayment.mutate(
      { paymentId, idempotencyKey: crypto.randomUUID() },
      {
        onSuccess: (intent) => {
          if (intent.clientSecret) {
            setRetryIntent({
              paymentId: intent.paymentId,
              clientSecret: intent.clientSecret,
            });
          }
        },
      },
    );
  }

  function handlePlaceAsHandoff() {
    if (!paymentId || placeAsHandoff.isPending) return;

    placeAsHandoff.mutate(
      { paymentId },
      {
        onSuccess: (order) => {
          clearCart();
          router.push(`/orders/${order.publicId}`);
        },
      },
    );
  }

  const copy =
    status === "failed"
      ? {
          icon: TriangleAlert,
          eyebrow: "Payment failed",
          title: "Your payment was not completed",
          body:
            paymentStatus.data?.failureMessage ??
            "No successful payment has been confirmed. You can try paying again below.",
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

  const retryReturnUrl =
    retryIntent && typeof window !== "undefined"
      ? `${window.location.origin}/pay?payment=${encodeURIComponent(
          retryIntent.paymentId,
        )}`
      : "";

  const handoffLabel =
    handoffMethod === "cod" ? "Pay with cash on delivery" : "Pay at pickup";

  const tone =
    status === "failed"
      ? {
          text: "text-destructive",
          bg: "bg-destructive/10",
          ring: "ring-destructive/15",
        }
      : {
          text: "text-primary",
          bg: "bg-primary/10",
          ring: "ring-primary/15",
        };

  // A full UUID reads as debug output on the confirmation screen. Prefer the
  // human order id; otherwise show a short, stable code from the payment id.
  const reference = orderPublicId
    ? { label: "Order", value: orderPublicId }
    : paymentId
      ? {
          label: "Reference",
          value: `#${paymentId.replace(/-/g, "").slice(-8).toUpperCase()}`,
        }
      : null;

  return (
    <section className="rounded-3xl border border-primary-100 bg-card p-6 text-center shadow-xs sm:p-8">
      <div
        className={`mx-auto flex size-16 items-center justify-center rounded-2xl ring-8 ${tone.bg} ${tone.text} ${tone.ring}`}
      >
        <Icon
          className={`size-7${status === "processing" ? " animate-pulse" : ""}`}
        />
      </div>

      <p
        className={`mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] ${tone.text}`}
      >
        {copy.eyebrow}
      </p>
      <h2 className="mt-2 text-balance text-2xl font-extrabold tracking-tight">
        {copy.title}
      </h2>
      <p className="mx-auto mt-2.5 max-w-xs text-pretty text-sm leading-6 text-muted-foreground">
        {copy.body}
      </p>

      {status === "processing" ? (
        <div className="mt-5 flex items-center justify-center gap-1.5">
          {[0, 160, 320].map((delay) => (
            <span
              key={delay}
              className="size-1.5 animate-bounce rounded-full bg-primary/50"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      ) : null}

      {reference ? (
        <div className="mt-6 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary/5 py-1.5 pl-3 pr-3.5">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {reference.label}
            </span>
            <span className="font-mono text-xs font-semibold tracking-wider text-foreground">
              {reference.value}
            </span>
          </span>
        </div>
      ) : null}

      {status === "failed" && retryIntent && stripePromise ? (
        <div className="mt-6 text-left">
          <Elements
            stripe={stripePromise}
            options={stripeElementsOptions(retryIntent.clientSecret)}
          >
            <StripePaymentPanel
              amountMinor={amountMinor}
              currencyCode={currencyCode}
              locale={locale}
              returnUrl={retryReturnUrl}
              onProcessing={() => {
                clearCart();
                router.push(
                  `/pay?payment=${encodeURIComponent(
                    retryIntent.paymentId,
                  )}&status=processing`,
                );
              }}
            />
          </Elements>
        </div>
      ) : null}

      {status === "failed" && !retryIntent ? (
        <div className="mt-6 space-y-3">
          {stripePromise ? (
            <Button
              type="button"
              onClick={handleRetry}
              disabled={retryPayment.isPending || !paymentId}
              className="h-11 w-full rounded-2xl"
            >
              {retryPayment.isPending ? "Starting payment…" : "Pay again"}
            </Button>
          ) : null}

          {handoffMethod ? (
            <Button
              type="button"
              variant="outline"
              onClick={handlePlaceAsHandoff}
              disabled={placeAsHandoff.isPending || !paymentId}
              className="h-11 w-full rounded-2xl"
            >
              {placeAsHandoff.isPending ? "Placing order…" : handoffLabel}
            </Button>
          ) : null}

          {retryPayment.isError || placeAsHandoff.isError ? (
            <p className="text-sm text-destructive">
              Something went wrong. Please try again.
            </p>
          ) : null}

          <Button asChild variant="ghost" className="h-11 w-full rounded-2xl">
            <Link href="/">Back to menu</Link>
          </Button>
        </div>
      ) : null}

      {status === "success" || !paymentId ? (
        <Button asChild className="mt-6 h-11 w-full rounded-2xl">
          <Link href={status === "success" ? orderHref : "/"}>
            {status === "success" ? "View order status" : "Back to menu"}
          </Link>
        </Button>
      ) : null}
    </section>
  );
}
