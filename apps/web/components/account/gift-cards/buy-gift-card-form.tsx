"use client";

import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { CheckCircle2, Gift, Mail } from "lucide-react";
import { useState } from "react";
import type {
  GiftCardDenominationsDto,
  GiftCardPurchaseIntentDto,
  Market,
} from "@repo/shared";

import {
  StripePaymentPanel,
  stripeElementsOptions,
} from "@/components/public/stripe-payment-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { usePurchaseGiftCard } from "@/hooks/account/use-account-promotions";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripePublishableKey
  ? loadStripe(stripePublishableKey)
  : null;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type BuyGiftCardFormProps = {
  market: Market;
  locale: string;
  denominations: GiftCardDenominationsDto;
};

export function BuyGiftCardForm({
  market,
  locale,
  denominations,
}: BuyGiftCardFormProps) {
  const purchase = usePurchaseGiftCard(market);
  const [amountMinor, setAmountMinor] = useState<number | null>(
    denominations.amountsMinor[0] ?? null,
  );
  const [recipientEmail, setRecipientEmail] = useState("");
  const [message, setMessage] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID(),
  );
  const [intent, setIntent] = useState<{
    dto: GiftCardPurchaseIntentDto;
    amountMinor: number;
    recipientEmail: string;
  } | null>(null);
  const [sent, setSent] = useState(false);

  const { currencyCode } = denominations;
  const emailValid = emailPattern.test(recipientEmail.trim());
  const canSubmit = amountMinor !== null && emailValid && !purchase.isPending;

  function resetForAnother() {
    setIntent(null);
    setSent(false);
    setRecipientEmail("");
    setMessage("");
    setAmountMinor(denominations.amountsMinor[0] ?? null);
    setIdempotencyKey(crypto.randomUUID());
    purchase.reset();
  }

  async function handleSubmit() {
    if (amountMinor === null || !emailValid || purchase.isPending) return;

    const trimmedMessage = message.trim();
    try {
      const dto = await purchase.mutateAsync({
        idempotencyKey,
        body: {
          amountMinor,
          recipientEmail: recipientEmail.trim(),
          message: trimmedMessage ? trimmedMessage : undefined,
        },
      });
      setIntent({ dto, amountMinor, recipientEmail: recipientEmail.trim() });
    } catch {
      // Mutation owns the rendered error state; keep the key so the user can retry.
    }
  }

  if (sent && intent) {
    return (
      <div className="rounded-3xl border border-emerald-300 bg-emerald-50 p-6 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <h3 className="mt-3 text-lg font-extrabold text-emerald-900">
          Gift card on its way
        </h3>
        <p className="mt-1 text-sm text-emerald-800">
          We&apos;re confirming your payment. Once it clears,{" "}
          {intent.recipientEmail} will get an email with their{" "}
          {formatMoney(intent.amountMinor, currencyCode, locale)} gift card.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={resetForAnother}
          className="mt-4 rounded-2xl border-emerald-300"
        >
          Buy another gift card
        </Button>
      </div>
    );
  }

  if (intent?.dto.clientSecret && stripePromise) {
    return (
      <div className="rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Almost done
        </p>
        <h3 className="mt-1 text-xl font-extrabold">
          Pay for the{" "}
          {formatMoney(intent.amountMinor, currencyCode, locale)} gift card
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Sending to {intent.recipientEmail}.
        </p>
        <Elements
          stripe={stripePromise}
          options={stripeElementsOptions(intent.dto.clientSecret)}
        >
          <StripePaymentPanel
            amountMinor={intent.amountMinor}
            currencyCode={currencyCode}
            locale={locale}
            returnUrl={
              typeof window === "undefined"
                ? ""
                : `${window.location.origin}/account/gift-cards`
            }
            onProcessing={() => setSent(true)}
          />
        </Elements>
        <Button
          type="button"
          variant="ghost"
          onClick={resetForAnother}
          className="mt-3 w-full rounded-2xl"
        >
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Gift className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Buy a gift card
          </p>
          <h2 className="mt-0.5 text-xl font-extrabold">Send to a friend</h2>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        <Label>Amount</Label>
        <div className="flex flex-wrap gap-2">
          {denominations.amountsMinor.map((amount) => {
            const selected = amount === amountMinor;

            return (
              <button
                key={amount}
                type="button"
                onClick={() => setAmountMinor(amount)}
                aria-pressed={selected}
                className={cn(
                  "rounded-2xl border px-4 py-2.5 text-sm font-semibold transition",
                  selected
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-primary-100 bg-background hover:border-primary/50",
                )}
              >
                {formatMoney(amount, currencyCode, locale)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 space-y-2">
        <Label htmlFor="recipientEmail">Recipient email</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="recipientEmail"
            type="email"
            value={recipientEmail}
            onChange={(event) => setRecipientEmail(event.target.value)}
            placeholder="friend@example.com"
            autoComplete="email"
            spellCheck={false}
            className="pl-9"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          They must already have an account — the card is added straight to it.
          Use your own email to top up your balance.
        </p>
      </div>

      <div className="mt-5 space-y-2">
        <Label htmlFor="giftMessage">Message (optional)</Label>
        <Textarea
          id="giftMessage"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Happy birthday! Enjoy a treat on me."
          rows={3}
          maxLength={500}
        />
      </div>

      {purchase.isError ? (
        <p
          aria-live="polite"
          className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {purchase.error.message}
        </p>
      ) : null}

      <Button
        type="button"
        disabled={!canSubmit}
        onClick={handleSubmit}
        className="mt-5 h-11 w-full rounded-2xl"
      >
        {purchase.isPending
          ? "Preparing secure payment…"
          : amountMinor !== null
            ? `Continue to pay ${formatMoney(amountMinor, currencyCode, locale)}`
            : "Continue to payment"}
      </Button>
    </div>
  );
}
