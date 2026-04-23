"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Minus,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  useCartItemCount,
  useCartOutletCode,
  useCartStore,
  useCartSubtotalMinor,
} from "@/stores/cart";

type OutletCartViewProps = {
  outletCode: string;
  outletName: string;
  locale: string;
};

type FulfillmentMode = "pre-order" | "dine-in" | "delivery";
type CouponOffer = {
  id: string;
  chip: string;
  code: string;
  title: string;
  subtitle: string;
  minOrderMinor: number;
  discountMinor: number;
};

const FULFILLMENT_OPTIONS: Array<{ id: FulfillmentMode; label: string }> = [
  { id: "pre-order", label: "Pre-order" },
  { id: "dine-in", label: "Dine in" },
  { id: "delivery", label: "Delivery" },
];

const TIME_WINDOWS = [
  "11am - 1pm",
  "1pm - 3pm",
  "3pm - 5pm",
  "5pm - 7pm",
  "7pm - 9pm",
  "9pm - 10pm",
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
  {
    id: "free-delivery",
    chip: "Delivery",
    code: "FREEDLV",
    title: "Free delivery",
    subtitle: "Tap to apply",
    minOrderMinor: 19900,
    discountMinor: 500,
  },
];

function dietaryForName(name: string): "veg" | "non_veg" {
  const t = name.toLowerCase();
  return /chicken|mutton|fish|lamb|beef|prawn|shrimp|egg/.test(t)
    ? "non_veg"
    : "veg";
}

function FoodMark({ kind }: { kind: "veg" | "non_veg" }) {
  const color = kind === "veg" ? "#3D9A36" : "#A05A4A";
  return (
    <svg
      className="size-4 shrink-0"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden
    >
      <rect
        x="1.25"
        y="1.25"
        width="17.5"
        height="17.5"
        rx="1"
        fill="#fff"
        stroke={color}
        strokeWidth="1.5"
        vectorEffect="nonScalingStroke"
      />
      {kind === "veg" ? (
        <circle cx="10" cy="10" r="3.75" fill={color} />
      ) : (
        <path d="M10 5.35L14.65 13.4H5.35L10 5.35Z" fill={color} />
      )}
    </svg>
  );
}

export function OutletCartView({
  outletCode,
  outletName,
  locale,
}: OutletCartViewProps) {
  const items = useCartStore((s) => s.items);
  const cartOutlet = useCartOutletCode();
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const itemCount = useCartItemCount();
  const subtotalMinor = useCartSubtotalMinor();

  const [fulfillment, setFulfillment] = useState<FulfillmentMode>("pre-order");
  const [selectedTimeWindow, setSelectedTimeWindow] = useState("5pm - 7pm");
  const [dropOffDetails, setDropOffDetails] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [appliedCouponId, setAppliedCouponId] = useState<string | null>(null);
  const [showCouponSheet, setShowCouponSheet] = useState(false);

  const groupedItems = useMemo(() => {
    const buckets = new Map<string, typeof items>();
    for (const item of items) {
      const list = buckets.get(item.kitchenName) ?? [];
      list.push(item);
      buckets.set(item.kitchenName, list);
    }
    return Array.from(buckets.entries());
  }, [items]);

  if (!items.length || cartOutlet !== outletCode) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-lg text-muted-foreground">Your cart is empty</p>
        <Button asChild variant="default" className="rounded-full">
          <Link href={`/outlets/${outletCode}`}>
            <ArrowLeft className="mr-2 size-4" />
            Back to menu
          </Link>
        </Button>
      </div>
    );
  }

  const currency = items[0]!.currency;
  const taxRate = currency === "INR" ? 0.05 : 0.2;
  const taxLabel = currency === "INR" ? "GST (5%)" : "VAT (20%)";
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

  function applyCouponById(couponId: string) {
    setAppliedCouponId(couponId);
    setShowCouponSheet(false);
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
    <div className="pb-28">
      <div className="space-y-4">
        <header className="mb-1 flex items-center gap-2">
          <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
            <Link href={`/outlets/${outletCode}`}>
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Secure checkout
            </p>
            <h1 className="text-xl font-extrabold leading-tight">Your order</h1>
          </div>
        </header>
        <section className="rounded-2xl border border-orange-100 bg-card p-4 shadow-xs sm:p-5">
          <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-primary">
            How do you want this order?
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Choose before you continue to checkout.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-surface-warm p-1">
            {FULFILLMENT_OPTIONS.map((option) => {
              const active = fulfillment === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFulfillment(option.id)}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-card text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex w-full items-center justify-between rounded-xl border border-orange-100 bg-surface-warm px-3 py-2.5 sm:px-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Pre-order · Current selection
              </p>
              <p className="truncate text-sm font-semibold text-foreground">
                Thu, Apr 16 · 5pm – 7pm
              </p>
              <p className="text-[11px] text-muted-foreground">
                Early dinner service · hot handoff
              </p>
            </div>
            <span className="ml-3 shrink-0 rounded-full border border-orange-200 bg-card px-2.5 py-1 text-[11px] font-semibold text-primary">
              Scheduled
            </span>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-xl border border-orange-100 bg-card p-3">
              <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-foreground">
                Time window
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Pick your preferred slot.
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {TIME_WINDOWS.map((slot) => {
                  const selected = selectedTimeWindow === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedTimeWindow(slot)}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-left transition-colors",
                        selected
                          ? "border-primary bg-primary/5"
                          : "border-orange-100 hover:border-orange-200",
                      )}
                    >
                      <p className="text-sm font-semibold">{slot}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {slot === "5pm - 7pm"
                          ? "Early dinner"
                          : slot === "7pm - 9pm"
                            ? "Dinner"
                            : "Slot"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-orange-100 bg-card p-3">
              <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-foreground">
                Delivery note (optional)
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Add landmark or call instruction for quick handoff.
              </p>
              <Textarea
                value={dropOffDetails}
                onChange={(e) => setDropOffDetails(e.target.value.slice(0, 180))}
                className="mt-2 min-h-20 rounded-xl border-orange-100 bg-card text-sm"
                placeholder="e.g. Tower B, 4th floor, call on arrival"
              />
              <p className="mt-1 text-right text-[11px] text-muted-foreground">
                {dropOffDetails.length}/180
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          {groupedItems.map(([kitchenName, kitchenItems]) => (
            <article
              key={kitchenName}
              className="rounded-2xl border border-orange-100 bg-card p-3 shadow-xs sm:p-4"
            >
              <h3 className="text-base font-bold">{kitchenName}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                4.6 ★ · 25-35 min
              </p>
              <ul className="mt-3 space-y-2">
                {kitchenItems.map((item) => (
                  <li
                    key={item.menuItemId}
                    className="flex items-center gap-3 rounded-xl border border-orange-100 bg-card px-2.5 py-2"
                  >
                    <FoodMark kind={dietaryForName(item.name)} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.name}</p>
                      <p className="text-sm font-semibold text-primary">
                        {formatMoney(item.priceMinor, item.currency, locale)}
                      </p>
                    </div>
                    <div className="flex items-center rounded-lg border border-orange-100 bg-surface-warm">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                        className="grid size-7 place-items-center text-muted-foreground"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                        className="grid size-7 place-items-center text-primary"
                        aria-label="Increase quantity"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.menuItemId)}
                      className="grid size-7 place-items-center text-muted-foreground hover:text-destructive"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-orange-100 bg-card p-3 shadow-xs sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-primary">
                Offers & coupons
              </p>
              <p className="text-sm font-semibold">Unlock instant savings</p>
            </div>
            {matchedCoupon ? (
              <button
                type="button"
                onClick={() => setAppliedCouponId(null)}
                className="text-xs font-semibold text-primary"
              >
                Remove
              </button>
            ) : null}
          </div>

          {matchedCoupon ? (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                Applied
              </p>
              <p className="mt-0.5 text-sm font-semibold text-emerald-900">
                {matchedCoupon.title}
              </p>
              <p className="text-xs text-emerald-700">
                You save {formatMoney(couponSavingsMinor, currency, locale)} today
              </p>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {COUPON_OFFERS.map((offer) => (
                <button
                  key={offer.id}
                  type="button"
                  onClick={() => applyCouponById(offer.id)}
                  className="rounded-xl border border-orange-100 bg-card px-2.5 py-2 text-left transition-colors hover:border-primary/40"
                >
                  <p className="inline-flex items-center rounded bg-surface-warm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    {offer.chip}
                  </p>
                  <p className="mt-1 text-sm font-semibold leading-snug">{offer.title}</p>
                  <p className="text-[11px] text-muted-foreground">{offer.subtitle}</p>
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 flex items-center gap-2">
            <Input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Have a code? Enter here"
              className="h-10 rounded-xl border-orange-100 bg-card text-sm uppercase"
            />
            <Button
              type="button"
              onClick={applyTypedCode}
              className="h-10 rounded-lg bg-primary px-4 text-sm font-bold hover:bg-primary/90"
            >
              Apply
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setShowCouponSheet(true)}
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-orange-100 px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-surface-warm"
          >
            View all coupons
            <ChevronRight className="size-4" />
          </button>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Bank & partner offers · T&C apply
          </p>
        </section>

        <section className="rounded-2xl border border-orange-100 bg-card p-3 shadow-xs sm:p-4">
          <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            Bill details
          </p>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Item total</span>
              <span className="font-semibold">
                {formatMoney(subtotalMinor, currency, locale)}
              </span>
            </div>
            {couponSavingsMinor > 0 ? (
              <div className="flex items-center justify-between text-emerald-700">
                <span>Coupon savings</span>
                <span className="font-semibold">
                  -{formatMoney(couponSavingsMinor, currency, locale)}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">{taxLabel}</span>
              <span className="font-semibold">{formatMoney(taxMinor, currency, locale)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Scheduled delivery</span>
              <span className="font-semibold text-emerald-700">FREE</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Platform fee</span>
              <span className="font-semibold">
                {formatMoney(platformFeeMinor, currency, locale)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-orange-100 pt-2.5">
              <span className="text-base font-extrabold">To pay</span>
              <span className="text-xl font-extrabold text-primary">
                {formatMoney(totalMinor, currency, locale)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Incl. of all taxes · Prices may change if items are edited
            </p>
          </div>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-[100001] border-t border-orange-100 bg-background/95 px-4 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-sm sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl items-center gap-3 rounded-2xl bg-foreground px-3 py-2.5 text-background shadow-[0_12px_34px_-16px_rgba(0,0,0,0.45)] sm:px-4">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-background/65">
              Next step
            </p>
            <p className="truncate text-sm font-semibold">
              Continue to payment · {itemCount} item{itemCount === 1 ? "" : "s"}
            </p>
          </div>
          <Button
            asChild
            className="h-10 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90"
          >
            <Link href={`/outlets/${outletCode}/checkout`}>
              {formatMoney(totalMinor, currency, locale)}
              <ChevronRight className="ml-1 size-4" />
            </Link>
          </Button>
        </div>
      </div>

      {showCouponSheet ? (
        <div className="fixed inset-0 z-[100002] bg-black/45 p-3 sm:p-6" role="dialog" aria-modal>
          <div className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-card shadow-xl">
            <div className="flex items-start justify-between border-b border-orange-100 px-4 py-3 sm:px-5">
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
                className="grid size-8 place-items-center rounded-lg border border-orange-100 text-muted-foreground"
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
                          : "border-orange-100 bg-card",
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
                          <p className="mt-1 text-xs text-muted-foreground">
                            Taxes apply on discounted value.
                          </p>
                        </div>
                        <Button
                          type="button"
                          onClick={() => applyCouponById(offer.id)}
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
