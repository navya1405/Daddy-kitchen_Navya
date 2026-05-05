"use client";

import Link from "next/link";
import { Anton, Bebas_Neue, Fraunces, Unbounded } from "next/font/google";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePublicPreOrderSlots } from "@/hooks/use-public-catalog";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  useCartItemCount,
  useCartOutletCode,
  useCartStore,
  useCartSubtotalMinor,
  useReopenCartBottomDock,
} from "@/stores/cart";
import { usePublicOrdersStore } from "@/stores/public-orders";

const cartFulfillmentHeadline = Unbounded({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  adjustFontFallback: true,
});

const cartFulfillmentKitchen = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  adjustFontFallback: true,
});

const cartFulfillmentChip = Anton({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

const cartFulfillmentTabs = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

type OutletCartViewProps = {
  outletCode: string;
  outletName: string;
  locale: string;
  market: string;
};

type PaymentMethod = "upi" | "card" | "wallet" | "netbanking" | "cod";

type FulfillmentMode = "pre-order" | "dine-in" | "delivery";
type PreOrderChannel = "collect" | "deliver";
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
  { id: "delivery", label: "Delivery" },
  { id: "pre-order", label: "Pre order" },
  { id: "dine-in", label: "Dine in" },
];

function slotHint(slot: string): string {
  const normalized = slot.toLowerCase();
  if (normalized.includes("breakfast")) return "Morning";
  if (normalized.includes("lunch")) return "Lunch";
  if (normalized.includes("dinner")) return "Dinner";
  if (normalized.includes("evening")) return "Evening rush";
  return "";
}

function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatIsoDateForDisplay(iso: string, locale: string): string {
  const loc = locale.startsWith("en-IN") ? "en-IN" : "en-GB";
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(loc, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatCutoffAt(value: string | null, locale: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const loc = locale.startsWith("en-IN") ? "en-IN" : "en-GB";
  return date.toLocaleTimeString(loc, {
    hour: "numeric",
    minute: "2-digit",
  });
}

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
  market,
}: OutletCartViewProps) {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const cartOutlet = useCartOutletCode();
  const clearCart = useCartStore((s) => s.clearCart);
  const reopenBottomDock = useReopenCartBottomDock();
  const placeOrder = usePublicOrdersStore((s) => s.placeOrder);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const itemCount = useCartItemCount();
  const subtotalMinor = useCartSubtotalMinor();

  const [fulfillment, setFulfillment] = useState<FulfillmentMode>("delivery");
  const [preOrderChannel, setPreOrderChannel] = useState<PreOrderChannel>("collect");
  const [preOrderDate, setPreOrderDate] = useState(todayIsoDate);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [dropOffDetails, setDropOffDetails] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [appliedCouponId, setAppliedCouponId] = useState<string | null>(null);
  const [showCouponSheet, setShowCouponSheet] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [confirming, setConfirming] = useState(false);

  const groupedItems = useMemo(() => {
    const buckets = new Map<string, typeof items>();
    for (const item of items) {
      const list = buckets.get(item.kitchenName) ?? [];
      list.push(item);
      buckets.set(item.kitchenName, list);
    }
    return Array.from(buckets.entries());
  }, [items]);

  const preOrderSlotsQuery = usePublicPreOrderSlots({
    outletCode,
    date: preOrderDate,
    enabled: fulfillment === "pre-order",
  });
  const availablePreOrderSlots = preOrderSlotsQuery.data ?? [];
  const selectedPreOrderSlot =
    availablePreOrderSlots.find((slot) => slot.id === selectedSlotId) ?? null;

  useEffect(() => {
    if (availablePreOrderSlots.length === 0) {
      setSelectedSlotId(null);
      return;
    }

    setSelectedSlotId((current) => {
      if (current && availablePreOrderSlots.some((slot) => slot.id === current)) {
        return current;
      }
      return availablePreOrderSlots[0]!.id;
    });
  }, [availablePreOrderSlots]);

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
  const taxRate = market === "UK" ? 0.2 : 0.05;
  const taxLabel = market === "UK" ? "VAT (20%)" : "GST (5%)";
  const platformFeeMinor = currency === "INR" ? 500 : 99;

  const needsDeliveryAddress =
    fulfillment === "delivery" ||
    (fulfillment === "pre-order" && preOrderChannel === "deliver");

  const matchedCoupon = COUPON_OFFERS.find((offer) => offer.id === appliedCouponId);
  const couponSavingsMinor = matchedCoupon
    ? Math.min(matchedCoupon.discountMinor, subtotalMinor)
    : 0;
  const taxMinor = Math.round((subtotalMinor - couponSavingsMinor) * taxRate);
  const totalMinor = Math.max(
    0,
    subtotalMinor - couponSavingsMinor + taxMinor + platformFeeMinor,
  );
  const canConfirmOrder =
    !confirming && (fulfillment !== "pre-order" || selectedPreOrderSlot !== null);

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

  function buildFulfillmentSummary(): string {
    if (fulfillment === "delivery") return "Delivery";
    if (fulfillment === "dine-in") return "Dine in";
    const channel =
      preOrderChannel === "collect" ? "Collect at restaurant" : "Deliver then";
    const slotLabel = selectedPreOrderSlot?.name ?? "Slot pending";
    return `Pre order · ${channel} · ${formatIsoDateForDisplay(preOrderDate, locale)} · ${slotLabel}`;
  }

  function handleConfirmOrder() {
    if (confirming) return;
    setConfirming(true);
    try {
      const paymentMethodLabel =
        PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label ?? paymentMethod;
      const lines = items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        priceMinor: i.priceMinor,
      }));
      placeOrder({
        outletCode,
        outletName,
        itemCount,
        totalMinor,
        currency,
        paymentMethodLabel,
        fulfillmentSummary: buildFulfillmentSummary(),
        lines,
      });
      clearCart();
      reopenBottomDock();
      router.push("/orders");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="pb-24 sm:pb-28">
      <div className="space-y-4">
        <header className="mb-1 flex items-center gap-2">
          <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
            <Link href={`/outlets/${outletCode}`}>
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Order & pay here
            </p>
            <h1 className="text-xl font-extrabold leading-tight">Your order</h1>
          </div>
        </header>
        <section className="relative overflow-hidden rounded-3xl border border-primary-400/35 bg-primary shadow-lg ring-1 ring-primary-950/15">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-28 size-[22rem] rounded-full bg-white/[0.14] blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-16 -left-16 size-56 rounded-full bg-primary-950/25 blur-2xl"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.14] via-transparent to-primary-950/25" />

          <div className="relative z-10 space-y-5 p-4 sm:space-y-6 sm:p-6 md:p-7">
            <header className="space-y-2.5 sm:space-y-3">
              <p
                className={cn(
                  cartFulfillmentKitchen.className,
                  "text-[0.8125rem] font-semibold italic leading-none tracking-[0.06em] text-primary-foreground/95 sm:text-[0.9375rem]",
                )}
              >
                Before you pay
              </p>
              <div className="flex flex-wrap items-end gap-2.5 sm:gap-3">
                <h2
                  className={cn(
                    cartFulfillmentHeadline.className,
                    "max-w-[20ch] text-[1.45rem] font-extrabold uppercase leading-[0.92] tracking-[0.04em] text-primary-foreground sm:text-[1.75rem] md:text-[2rem]",
                  )}
                >
                  How should we send this?
                </h2>
                <span
                  className={cn(
                    cartFulfillmentChip.className,
                    "inline-flex items-center rounded-full border border-white/40 bg-white/15 px-2.5 py-1.5 text-[0.625rem] uppercase leading-none tracking-[0.18em] text-primary-foreground sm:px-3 sm:py-2 sm:text-[0.6875rem]",
                  )}
                >
                  Your call
                </span>
              </div>
              <p className="max-w-prose text-sm font-medium leading-relaxed text-primary-foreground/88 sm:text-[0.9375rem]">
                You can still change this before you pay.
              </p>
              <div className="h-0.5 max-w-xs rounded-full bg-gradient-to-r from-white/80 via-white/35 to-transparent" />
            </header>

            <div
              className="flex rounded-2xl border border-white/30 bg-black/15 p-1 shadow-inner backdrop-blur-md sm:p-1.5"
              role="tablist"
              aria-label="Order type"
            >
            {FULFILLMENT_OPTIONS.map((option) => {
              const active = fulfillment === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                    role="tab"
                    aria-selected={active}
                  onClick={() => setFulfillment(option.id)}
                  className={cn(
                      cartFulfillmentTabs.className,
                      "min-h-12 flex-1 rounded-xl px-1.5 py-2.5 text-[0.98rem] uppercase leading-none tracking-[0.06em] transition-all sm:min-h-[3.25rem] sm:text-[1.08rem]",
                    active
                        ? "bg-white text-primary shadow-md ring-1 ring-white/80"
                        : "text-primary-foreground/88 hover:bg-white/10 hover:text-primary-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

            <article className="rounded-3xl border border-white/75 bg-white p-4 shadow-md sm:p-5 md:p-6">
              <div className="rounded-2xl border border-primary-100/90 bg-gradient-to-br from-primary-50/90 via-white to-white p-4 ring-1 ring-primary-200/40 sm:p-5">
                {fulfillment === "pre-order" ? (
                  <>
                    <p
                      className={cn(
                        cartFulfillmentChip.className,
                        "text-[0.625rem] tracking-[0.2em] text-primary",
                      )}
                    >
                      Pre order
                    </p>
                    <p className="mt-2 text-base font-extrabold leading-snug tracking-tight text-primary-950 sm:text-lg">
                      {formatIsoDateForDisplay(preOrderDate, locale)}
                      {preOrderChannel === "collect" ? (
                        <> · Collect at {outletName}</>
                      ) : (
                        <> · Delivery</>
                      )}
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-muted-foreground">
                      {preOrderChannel === "collect"
                        ? selectedPreOrderSlot
                          ? `Food ready in ${selectedPreOrderSlot.name}`
                          : "Choose a slot below"
                        : selectedPreOrderSlot
                          ? `Deliver in ${selectedPreOrderSlot.name} — use the address below`
                          : "Choose a slot below"}
                    </p>
                  </>
                ) : fulfillment === "delivery" ? (
                  <>
                    <p
                      className={cn(
                        cartFulfillmentChip.className,
                        "text-[0.625rem] tracking-[0.2em] text-primary",
                      )}
                    >
                      Delivery
                    </p>
                    <p className="mt-2 text-base font-extrabold leading-snug tracking-tight text-primary-950 sm:text-lg">
                      From {outletName}
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-muted-foreground">
                      Est. 25–35 min after the kitchen accepts
                    </p>
                  </>
                ) : (
                  <>
                    <p
                      className={cn(
                        cartFulfillmentChip.className,
                        "text-[0.625rem] tracking-[0.2em] text-primary",
                      )}
                    >
                      Dine in
                    </p>
                    <p className="mt-2 text-base font-extrabold leading-snug tracking-tight text-primary-950 sm:text-lg">
                      {outletName}
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-muted-foreground">
                      We start cooking once you are seated and the order is confirmed.
                    </p>
                  </>
                )}
          </div>

              {fulfillment === "pre-order" ? (
                <div className="mt-6 space-y-5">
                  <p
                    className={cn(
                      cartFulfillmentKitchen.className,
                      "text-sm font-medium italic leading-relaxed text-primary-950/90 sm:text-[0.9375rem]",
                    )}
                  >
                    Book ahead: collect at the restaurant, or choose a date and time and we
                    deliver then.
                  </p>

                  <div
                    className="flex rounded-2xl border border-primary-100 bg-primary-50/60 p-1 ring-1 ring-primary-100/80"
                    role="group"
                    aria-label="Pre order type"
                  >
                    <button
                      type="button"
                      onClick={() => setPreOrderChannel("collect")}
                      className={cn(
                        cartFulfillmentTabs.className,
                        "min-h-11 flex-1 rounded-xl px-2 py-2.5 text-[0.95rem] uppercase tracking-[0.05em] transition-all sm:text-[1rem]",
                        preOrderChannel === "collect"
                          ? "bg-white text-primary shadow-md ring-1 ring-primary-200/80"
                          : "text-primary-950/55 hover:text-primary-950",
                      )}
                    >
                      Collect at restaurant
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreOrderChannel("deliver")}
                      className={cn(
                        cartFulfillmentTabs.className,
                        "min-h-11 flex-1 rounded-xl px-2 py-2.5 text-[0.95rem] uppercase tracking-[0.05em] transition-all sm:text-[1rem]",
                        preOrderChannel === "deliver"
                          ? "bg-white text-primary shadow-md ring-1 ring-primary-200/80"
                          : "text-primary-950/55 hover:text-primary-950",
                      )}
                    >
                      Deliver then
                    </button>
                  </div>

                  <div className="rounded-2xl border border-primary-100 bg-white p-4 shadow-sm sm:p-4">
                    <label
                      htmlFor="pre-order-date"
                      className={cn(
                        cartFulfillmentHeadline.className,
                        "text-xs font-bold uppercase tracking-[0.12em] text-primary-950",
                      )}
                    >
                      Date
                    </label>
                    <p className="mt-1 text-xs font-medium text-muted-foreground sm:text-sm">
                      Day you will collect or receive the order.
                    </p>
                    <Input
                      id="pre-order-date"
                      type="date"
                      min={todayIsoDate()}
                      value={preOrderDate}
                      onChange={(e) => setPreOrderDate(e.target.value)}
                      className={cn(
                        cartFulfillmentTabs.className,
                        "mt-3 h-11 rounded-xl border-primary-200 bg-primary-50/40 text-lg uppercase tracking-wider text-primary-950",
                      )}
                    />
                  </div>

                  <div>
                    <p
                      className={cn(
                        cartFulfillmentHeadline.className,
                        "text-xs font-bold uppercase tracking-[0.12em] text-primary-950",
                      )}
                    >
                      Time window
                    </p>
                    <p className="mt-1 text-xs font-medium text-muted-foreground sm:text-sm">
                      {preOrderChannel === "collect"
                        ? "When should it be ready for you to pick up?"
                        : "When should we aim to deliver?"}
                    </p>
                    <ul
                      className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2"
                      role="listbox"
                      aria-label="Pre order time"
                    >
                      {preOrderSlotsQuery.isPending ? (
                        <li className="col-span-full flex items-center gap-2 rounded-2xl border border-primary-100 bg-white px-3.5 py-4 text-sm text-muted-foreground">
                          <Loader2 className="size-4 animate-spin" />
                          Loading available slots...
                        </li>
                      ) : preOrderSlotsQuery.isError ? (
                        <li className="col-span-full rounded-2xl border border-primary-100 bg-white px-3.5 py-4 text-sm text-muted-foreground">
                          Could not load pre-order slots for this date.
                        </li>
                      ) : availablePreOrderSlots.length === 0 ? (
                        <li className="col-span-full rounded-2xl border border-primary-100 bg-white px-3.5 py-4 text-sm text-muted-foreground">
                          No pre-order slots available for {formatIsoDateForDisplay(preOrderDate, locale)}.
                        </li>
                      ) : (
                        availablePreOrderSlots.map((slot) => {
                          const selected = selectedSlotId === slot.id;
                          const hint = slotHint(slot.name);
                          const cutoff = formatCutoffAt(slot.orderCutoffAt, locale);
                          return (
                            <li key={slot.id}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => setSelectedSlotId(slot.id)}
                                className={cn(
                                  "flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all",
                                  selected
                                    ? "border-primary bg-gradient-to-br from-primary/12 via-primary-50/80 to-white shadow-md ring-1 ring-primary/35"
                                    : "border-primary-100 bg-white hover:border-primary-300/80 hover:shadow-sm",
                                )}
                              >
                                <span
                                  className={cn(
                                    "grid size-[18px] shrink-0 place-items-center rounded-full border-2",
                                    selected
                                      ? "border-primary"
                                      : "border-primary-200",
                                  )}
                                  aria-hidden
                                >
                                  {selected ? (
                                    <span className="size-2.5 rounded-full bg-primary" />
                                  ) : null}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span
                                    className={cn(
                                      cartFulfillmentTabs.className,
                                      "block text-[1.05rem] uppercase tracking-[0.04em] text-primary-950",
                                    )}
                                  >
                                    {slot.name}
                                  </span>
                                  <span
                                    className={cn(
                                      cartFulfillmentKitchen.className,
                                      "mt-0.5 block text-xs font-semibold italic text-muted-foreground",
                                    )}
                                  >
                                    {hint || `${slot.itemCount} dishes available`}
                                    {cutoff ? ` · Order before ${cutoff}` : ""}
                                  </span>
                                </span>
                              </button>
                            </li>
                          );
                        })
                      )}
                    </ul>
              </div>

                  <div className="rounded-xl bg-primary-950 px-3.5 py-3 text-center shadow-inner sm:px-4">
                    <p className="text-xs font-medium leading-relaxed text-white/90 sm:text-sm">
                      You can change this order until{" "}
                      <span
                        className={cn(
                          cartFulfillmentChip.className,
                          "text-[0.7rem] tracking-[0.14em] text-amber-200 sm:text-xs",
                        )}
                      >
                        24 hours before
                      </span>{" "}
                      your chosen date.
                    </p>
            </div>

                  {preOrderChannel === "deliver" ? (
                    <div className="rounded-2xl border border-primary-100 bg-primary-50/40 p-4">
                      <p
                        className={cn(
                          cartFulfillmentHeadline.className,
                          "text-xs font-bold uppercase tracking-[0.12em] text-primary-950",
                        )}
                      >
                        Delivery instructions (optional)
                      </p>
                      <p className="mt-1 text-xs font-medium text-muted-foreground sm:text-sm">
                        Gate, tower, or call preference for that drop.
                      </p>
                      <Textarea
                        value={dropOffDetails}
                        onChange={(e) => setDropOffDetails(e.target.value.slice(0, 180))}
                        className="mt-2 min-h-[4.5rem] rounded-xl border-primary-200 bg-white text-sm"
                        placeholder="e.g. Tower B, 4th floor — call when downstairs"
                      />
                      <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">
                        {dropOffDetails.length}/180
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {fulfillment === "delivery" ? (
                <div className="mt-6 rounded-2xl border border-primary-100 bg-primary-50/40 p-4 sm:p-5">
                  <p
                    className={cn(
                      cartFulfillmentHeadline.className,
                      "text-xs font-bold uppercase tracking-[0.12em] text-primary-950",
                    )}
                  >
                    Instructions for the rider (optional)
                  </p>
                  <p className="mt-1 text-xs font-medium text-muted-foreground sm:text-sm">
                    Gate, tower, or call preference — keeps the first drop smooth.
                  </p>
                  <Textarea
                    value={dropOffDetails}
                    onChange={(e) => setDropOffDetails(e.target.value.slice(0, 180))}
                    className="mt-2 min-h-[4.5rem] rounded-xl border-primary-200 bg-white text-sm"
                    placeholder="e.g. Tower B, 4th floor — call when downstairs"
                  />
                  <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">
                    {dropOffDetails.length}/180
                  </p>
                </div>
              ) : null}
            </article>
          </div>
        </section>

        {needsDeliveryAddress ? (
          <section className="rounded-2xl border border-primary-100 bg-card p-3 shadow-xs sm:p-4">
            <div className="rounded-xl border border-primary-100 bg-card px-3 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                      Deliver to
                    </p>
                    <p className="text-base font-bold text-foreground">Home</p>
                    <p className="text-sm text-muted-foreground">MG Road, Bengaluru</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                  25–35 min
                </span>
              </div>
              <button
                type="button"
                className="mt-2 text-left text-sm font-semibold text-primary hover:underline"
              >
                Edit address & instructions
              </button>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-primary-100 bg-surface-warm/50 px-3 py-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 shrink-0 text-primary" />
              <span>Rider hygiene & sealed bags · Order updates on SMS & app</span>
            </div>
          </section>
        ) : null}

        <section className="space-y-3">
          {groupedItems.map(([kitchenName, kitchenItems]) => (
            <article
              key={kitchenName}
              className="rounded-2xl border border-primary-100 bg-card p-3 shadow-xs sm:p-4"
            >
              <h3 className="text-base font-bold">{kitchenName}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                4.6 ★ · 25-35 min
              </p>
              <ul className="mt-3 space-y-2">
                {kitchenItems.map((item) => (
                  <li
                    key={item.menuItemId}
                    className="flex items-center gap-3 rounded-xl border border-primary-100 bg-card px-2.5 py-2"
                  >
                    <FoodMark kind={dietaryForName(item.name)} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.name}</p>
                      <p className="text-sm font-semibold text-primary">
                        {formatMoney(item.priceMinor, item.currency, locale)}
                      </p>
                    </div>
                    <div className="flex items-center rounded-lg border border-primary-100 bg-surface-warm">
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

        <section className="rounded-2xl border border-primary-100 bg-card p-3 shadow-xs sm:p-4">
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
                  className="rounded-xl border border-primary-100 bg-card px-2.5 py-2 text-left transition-colors hover:border-primary/40"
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
              className="h-10 rounded-xl border-primary-100 bg-card text-sm uppercase"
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
            className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-primary-100 px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-surface-warm"
          >
            View all coupons
            <ChevronRight className="size-4" />
          </button>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Bank & partner offers · T&C apply
          </p>
        </section>

        <section className="rounded-2xl border border-primary-100 bg-card p-3 shadow-xs sm:p-4">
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
            <div className="mt-2 flex items-center justify-between border-t border-primary-100 pt-2.5">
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
                      "size-4 shrink-0 rounded-full border",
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

        <section className="rounded-2xl border border-primary-100 bg-card p-3 text-xs text-muted-foreground shadow-xs sm:p-4">
          <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-primary">
            Terms & cancellation
          </p>
          <p className="mt-1.5">
            By paying, you agree to our Terms of Use & Privacy Policy. Orders cannot be
            canceled once the restaurant starts cooking.
          </p>
        </section>

        <section className="relative overflow-hidden rounded-3xl border border-primary-400/35 bg-primary p-5 shadow-lg ring-1 ring-primary-950/15 sm:p-6">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.12] via-transparent to-primary-950/25" />
          <div className="relative z-10 space-y-4">
            <div>
              <p
                className={cn(
                  cartFulfillmentKitchen.className,
                  "text-sm font-semibold italic text-primary-foreground/95",
                )}
              >
                Ready when you are
              </p>
              <p
                className={cn(
                  cartFulfillmentHeadline.className,
                  "mt-2 text-xl font-extrabold uppercase leading-tight tracking-[0.04em] text-primary-foreground sm:text-2xl",
                )}
              >
                Confirm your order
              </p>
              <p className="mt-2 text-sm font-medium text-primary-foreground/88">
                We will send {itemCount} item{itemCount === 1 ? "" : "s"} for{" "}
                {formatMoney(totalMinor, currency, locale)} ·{" "}
                {PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label ?? paymentMethod}
              </p>
            </div>
            <Button
              type="button"
              onClick={handleConfirmOrder}
              disabled={!canConfirmOrder}
              className="inline-flex h-12 w-full items-center justify-center gap-1 rounded-2xl border-0 bg-white text-base font-extrabold text-primary shadow-md hover:bg-white/95"
            >
              {confirming ? "Placing…" : "Confirm order"}
              {!confirming ? <ChevronRight className="size-5" /> : null}
            </Button>
            {fulfillment === "pre-order" && !selectedPreOrderSlot ? (
              <p className="text-center text-xs text-primary-foreground/88">
                Pick an available pre-order slot to continue.
              </p>
            ) : null}
            <p className="text-center text-xs text-primary-foreground/80">
              Opens your orders tab with a live countdown until handoff.
            </p>
          </div>
        </section>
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
