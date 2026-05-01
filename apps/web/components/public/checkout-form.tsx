"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Loader2, MapPin, ShieldCheck, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  useCartItemCount,
  useCartOutletCode,
  useCartStore,
  useCartSubtotalMinor,
} from "@/stores/cart";

type CheckoutFormProps = {
  outletCode: string;
  outletName: string;
  locale: string;
  market: string;
};

type PaymentMethod = "upi" | "card" | "wallet" | "netbanking" | "cod";
type CouponOffer = {
  id: string;
  chip: string;
  code: string;
  title: string;
  subtitle: string;
  minOrderMinor: number;
  discountMinor: number;
};

const PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  label: string;
  detail: string;
  badge?: string;
}> = [
  { id: "upi", label: "UPI", detail: "PhonePe · Google Pay · Paytm · BHIM" },
  { id: "card", label: "Credit / Debit card", detail: "Visa, Mastercard, RuPay, Amex" },
  { id: "wallet", label: "Wallets", detail: "Mobikwik, Amazon Pay, others" },
  { id: "netbanking", label: "Netbanking", detail: "All major banks" },
  { id: "cod", label: "Cash on delivery", detail: "Pay when you receive", badge: "Popular" },
];

const COUPON_OFFERS: CouponOffer[] = [
  {
    id: "kitchen-50",
    chip: "Kitchen",
    code: "DADDY50",
    title: "₹50 off on your order",
    subtitle: "Tap to apply",
    minOrderMinor: 29900,
    discountMinor: 5000,
  },
  {
    id: "party-25",
    chip: "Party",
    code: "PARTY25",
    title: "25% off — max ₹80",
    subtitle: "Tap to apply",
    minOrderMinor: 19900,
    discountMinor: 8000,
  },
  {
    id: "first-100",
    chip: "First order",
    code: "FIRST100",
    title: "₹100 off — first order",
    subtitle: "Tap to apply",
    minOrderMinor: 39900,
    discountMinor: 10000,
  },
];

export function CheckoutForm({
  outletCode,
  outletName,
  locale,
  market,
}: CheckoutFormProps) {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const cartOutlet = useCartOutletCode();
  const itemCount = useCartItemCount();
  const subtotalMinor = useCartSubtotalMinor();

  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">("delivery");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [couponCode, setCouponCode] = useState("");
  const [appliedCouponId, setAppliedCouponId] = useState<string | null>("first-100");
  const [showCouponSheet, setShowCouponSheet] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!items.length || cartOutlet !== outletCode) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
        <p className="text-lg text-muted-foreground">Your cart is empty</p>
        <Button asChild className="rounded-full bg-primary hover:bg-primary/90">
          <Link href={`/outlets/${outletCode}`}>
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to Menu
          </Link>
        </Button>
      </div>
    );
  }

  const currency = items[0]!.currency;
  const taxRate = market === "UK" ? 0.2 : 0.05;
  const taxLabel = market === "UK" ? "VAT (20%)" : "GST (5%)";
  const platformFeeMinor = currency === "INR" ? 500 : 99;
  const matchedCoupon = COUPON_OFFERS.find((offer) => offer.id === appliedCouponId);
  const couponSavingsMinor = matchedCoupon
    ? Math.min(matchedCoupon.discountMinor, subtotalMinor)
    : 0;
  const taxMinor = Math.round((subtotalMinor - couponSavingsMinor) * taxRate);
  const totalMinor = Math.max(
    0,
    subtotalMinor - couponSavingsMinor + taxMinor + platformFeeMinor,
  );

  async function handlePay() {
    setSubmitting(true);
    router.push(
      `/pay?amountMinor=${totalMinor}&currency=${currency}&items=${itemCount}`,
    );
  }

  function applyTypedCode() {
    const normalized = couponCode.trim().toUpperCase();
    const matched = COUPON_OFFERS.find((offer) => offer.code === normalized);
    if (matched) {
      setAppliedCouponId(matched.id);
      setCouponCode("");
    }
  }

  return (
    <div className="space-y-3 pb-28">
      <header className="flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
          <Link href={`/outlets/${outletCode}/cart`}>
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Secure checkout
          </p>
          <h1 className="text-xl font-extrabold leading-tight">How do you want it?</h1>
        </div>
      </header>

      <section className="rounded-2xl border border-primary-100 bg-card p-3 shadow-xs sm:p-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-warm p-1">
          {(["delivery", "pickup"] as const).map((mode) => {
            const active = fulfillment === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setFulfillment(mode)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-semibold capitalize transition-colors",
                  active
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {mode}
              </button>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl border border-primary-100 bg-card px-3 py-3">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 text-primary" />
              <div>
                <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  Deliver to
                </p>
                <p className="text-base font-bold">Home</p>
                <p className="text-sm text-muted-foreground">MG Road, Bengaluru</p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
              25-35 min
            </span>
          </div>
          <button
            type="button"
            className="mt-2 text-sm font-semibold text-primary hover:underline"
          >
            Edit address & instructions →
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-primary-100 bg-card px-3 py-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-primary" />
          Rider hygiene & sealed bags · Order updates on SMS & app
        </div>
      </section>

      <section className="rounded-2xl border border-primary-100 bg-card p-3 shadow-xs sm:p-4">
        <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-primary">
          Offers & coupons
        </p>
        <p className="text-sm font-semibold">Save more on this order</p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {COUPON_OFFERS.map((offer) => (
            <button
              key={offer.id}
              type="button"
              onClick={() => setAppliedCouponId(offer.id)}
              className={cn(
                "rounded-xl border px-2.5 py-2 text-left transition-colors",
                appliedCouponId === offer.id
                  ? "border-emerald-300 bg-emerald-50"
                  : "border-primary-100 hover:border-primary/40",
              )}
            >
              <p className="inline-flex items-center rounded bg-surface-warm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                {offer.chip}
              </p>
              <p className="mt-1 text-sm font-semibold leading-snug">{offer.title}</p>
              <p className="text-[11px] text-muted-foreground">{offer.subtitle}</p>
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Input
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            placeholder="Have a code? Enter here"
            className="h-10 rounded-xl border-primary-100 bg-card text-sm uppercase"
          />
          <Button
            type="button"
            onClick={applyTypedCode}
            className="h-10 rounded-lg bg-foreground px-4 text-sm font-bold text-background hover:bg-foreground/90"
          >
            Apply
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setShowCouponSheet(true)}
          className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-primary-100 px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-surface-warm"
        >
          View all coupons
          <ChevronRight className="size-4" />
        </button>
      </section>

      <section className="rounded-2xl border border-primary-100 bg-card p-3 shadow-xs sm:p-4">
        <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-primary">
          Payment method
        </p>
        <div className="mt-3 space-y-2">
          {PAYMENT_METHODS.map((method) => {
            const active = paymentMethod === method.id;
            return (
              <button
                key={method.id}
                type="button"
                onClick={() => setPaymentMethod(method.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                  active
                    ? "border-primary bg-primary/5"
                    : "border-primary-100 bg-card hover:border-primary-200",
                )}
              >
                <span
                  className={cn(
                    "size-4 rounded-full border",
                    active ? "border-primary bg-primary" : "border-primary-200",
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {method.label}
                    {method.badge ? (
                      <span className="ml-1.5 rounded bg-surface-warm px-1 py-0.5 text-[10px] uppercase tracking-wide text-primary">
                        {method.badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="block text-xs text-muted-foreground">{method.detail}</span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Your payment is secured with 256-bit encryption. We never store full card
          numbers.
        </p>
      </section>

      <section className="rounded-2xl border border-primary-100 bg-card p-3 shadow-xs sm:p-4">
        <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          Summary
        </p>
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Item total</span>
            <span className="font-semibold">{formatMoney(subtotalMinor, currency, locale)}</span>
          </div>
          {couponSavingsMinor > 0 ? (
            <div className="flex justify-between text-emerald-700">
              <span>Coupon savings</span>
              <span className="font-semibold">
                -{formatMoney(couponSavingsMinor, currency, locale)}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span className="text-muted-foreground">{taxLabel}</span>
            <span className="font-semibold">{formatMoney(taxMinor, currency, locale)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Scheduled delivery</span>
            <span className="font-semibold text-emerald-700">On us</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Platform fee</span>
            <span className="font-semibold">{formatMoney(platformFeeMinor, currency, locale)}</span>
          </div>
          <div className="flex justify-between border-t border-primary-100 pt-2 text-base font-extrabold">
            <span>To pay</span>
            <span className="text-primary">{formatMoney(totalMinor, currency, locale)}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Incl. of all taxes · Prices may change if items are edited
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-primary-100 bg-card p-3 text-xs text-muted-foreground shadow-xs sm:p-4">
        <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-primary">
          Terms & cancellation
        </p>
        <p className="mt-1.5">
          By paying, you agree to our Terms of Use & Privacy Policy. Orders cannot
          be canceled once the restaurant starts cooking.
        </p>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-[100001] border-t border-primary-100 bg-background/95 px-4 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-sm sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 rounded-2xl bg-foreground px-3 py-2.5 text-background shadow-[0_12px_34px_-16px_rgba(0,0,0,0.45)] sm:px-4">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-background/65">
              Paying with
            </p>
            <p className="truncate text-sm font-semibold uppercase">
              {paymentMethod} · {itemCount} item{itemCount === 1 ? "" : "s"}
            </p>
          </div>
          <Button
            type="button"
            onClick={handlePay}
            disabled={submitting}
            className="h-10 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90"
          >
            {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
            {submitting ? "Redirecting..." : `Pay ${formatMoney(totalMinor, currency, locale)}`}
            {!submitting ? <ChevronRight className="ml-1 size-4" /> : null}
          </Button>
        </div>
      </div>

      {showCouponSheet ? (
        <div className="fixed inset-0 z-[100002] bg-black/45 p-3 sm:p-6" role="dialog" aria-modal>
          <div className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-card shadow-xl">
            <div className="flex items-start justify-between border-b border-primary-100 px-4 py-3 sm:px-5">
              <div>
                <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-primary">
                  All coupons & offers
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Select an offer. One coupon per order.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCouponSheet(false)}
                className="grid size-8 place-items-center rounded-lg border border-primary-100 text-muted-foreground"
                aria-label="Close coupons"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-3 sm:p-4">
              <div className="grid gap-3">
                {COUPON_OFFERS.map((offer) => {
                  const active = offer.id === appliedCouponId;
                  return (
                    <article
                      key={offer.id}
                      className={cn(
                        "rounded-xl border px-3 py-3",
                        active
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-primary-100 bg-card",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="inline-flex items-center rounded bg-surface-warm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                            {offer.chip}
                          </p>
                          <p className="mt-1 text-base font-bold leading-tight text-foreground">
                            {offer.title}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Min. order {formatMoney(offer.minOrderMinor, currency, locale)}
                            · Code {offer.code}
                          </p>
                        </div>
                        <Button
                          type="button"
                          onClick={() => {
                            setAppliedCouponId(offer.id);
                            setShowCouponSheet(false);
                          }}
                          className={cn(
                            "h-9 rounded-lg px-4 text-xs font-bold uppercase",
                            active
                              ? "bg-emerald-600 text-white hover:bg-emerald-600"
                              : "bg-primary text-primary-foreground hover:bg-primary/90",
                          )}
                        >
                          {active ? "Applied" : "Apply"}
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
