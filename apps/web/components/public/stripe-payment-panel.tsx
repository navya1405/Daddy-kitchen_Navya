"use client";

import { PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import type { StripeElementsOptions } from "@stripe/stripe-js";
import { RefreshCw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

type StripePaymentPanelProps = {
  amountMinor: number;
  currencyCode: string;
  locale: string;
  returnUrl: string;
  onProcessing: () => void;
};

export const stripeElementsOptions = (
  clientSecret: string,
): StripeElementsOptions => ({
  clientSecret,
  appearance: {
    theme: "stripe",
    variables: {
      borderRadius: "16px",
      colorPrimary: "#2563eb",
    },
  },
});

export function StripePaymentPanel({
  amountMinor,
  currencyCode,
  locale,
  returnUrl,
  onProcessing,
}: StripePaymentPanelProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  async function confirmPayment() {
    if (!stripe || !elements || isConfirming) return;

    setIsConfirming(true);
    setErrorMessage(null);

    const result = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
      redirect: "if_required",
    });

    if (result.error) {
      setErrorMessage(
        result.error.message ?? "Payment could not be confirmed. Please retry.",
      );
      setIsConfirming(false);
      return;
    }

    onProcessing();
  }

  return (
    <div className="mt-5 rounded-3xl border border-primary-100 bg-background p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Secure online payment
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Pay {formatMoney(amountMinor, currencyCode, locale)} with Stripe.
          </p>
        </div>
        {isConfirming ? (
          <RefreshCw className="size-4 animate-spin text-primary" />
        ) : null}
      </div>

      <div className="mt-4">
        <PaymentElement />
      </div>

      {errorMessage ? (
        <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {errorMessage}
        </div>
      ) : null}

      <Button
        type="button"
        disabled={!stripe || !elements || isConfirming}
        onClick={confirmPayment}
        className="mt-4 h-11 w-full rounded-2xl"
      >
        {isConfirming
          ? "Confirming payment..."
          : `Pay ${formatMoney(amountMinor, currencyCode, locale)}`}
      </Button>
    </div>
  );
}
