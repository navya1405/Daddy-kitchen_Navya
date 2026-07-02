"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import {
  ArrowLeft,
  ChevronDown,
  Gift,
  Heart,
  LocateFixed,
  LockKeyhole,
  Plus,
  RefreshCw,
  Sparkles,
  TicketPercent,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AccountSavedAddressDto,
  CustomerPromoCodeDto,
  Market,
  PublicCheckoutQuoteRequest,
  PublicPaymentIntentDto,
  PublicOrderCreateRequest,
} from "@repo/shared";

import {
  useAccountGiftCards,
  useAccountPromoCodes,
} from "@/hooks/account/use-account-promotions";
import { useAccountSavedAddresses } from "@/hooks/account/use-saved-addresses";
import { useAuth } from "@/hooks/use-auth";
import {
  usePublicCheckoutQuote,
  usePublicPaymentIntentCreate,
  usePublicOrderCreate,
} from "@/hooks/use-public-catalog";
import { useServiceability } from "@/hooks/use-serviceability";
import { PublicApiError } from "@/lib/api/public-fetch";
import {
  cartModeBadgeClass,
  cartModeDisplayLabel,
  normalizeCartMode,
} from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";
import { formatPostalCodeInput } from "@/lib/postal-code";
import {
  validateCheckoutFields,
  type CheckoutFieldErrors,
} from "@/lib/checkout-field-validation";
import { clearFieldError, FIELD_LIMITS } from "@/lib/form-validation";
import {
  useCartMode,
  useCartOutletCode,
  useCartStore,
  useCartSubtotalMinor,
} from "@/stores/cart";
import {
  CartItemsEditor,
  type ValidatedCartLine,
} from "@/components/public/cart-items-editor";
import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { Button } from "@/components/ui/button";
import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  StripePaymentPanel,
  stripeElementsOptions,
} from "@/components/public/stripe-payment-panel";

const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripePublishableKey
  ? loadStripe(stripePublishableKey)
  : null;
const collapsedSavedOfferCount = 2;

type CheckoutFormProps = {
  outletCode: string;
  outletName: string;
  locale: string;
  market: Market;
};

function formatSavedAddress(address: AccountSavedAddressDto) {
  return [
    address.addressLine1,
    address.addressLine2,
    address.locality,
    address.city,
    address.state,
    address.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
}

function describePromoBenefit(
  promo: CustomerPromoCodeDto,
  currency: string,
  locale: string,
) {
  if (promo.discountType === "free_delivery") {
    return "Free delivery";
  }

  if (promo.discountType === "percentage") {
    const percent = (promo.percentageBasisPoints ?? 0) / 100;
    const base = `${percent % 1 === 0 ? percent : percent.toFixed(2)}% off`;
    return promo.maxDiscountMinor
      ? `${base} up to ${formatMoney(promo.maxDiscountMinor, currency, locale)}`
      : base;
  }

  return `${formatMoney(promo.amountMinor ?? 0, currency, locale)} off`;
}

function getPublicApiFieldError(
  error: unknown,
  field: "couponCode" | "giftCardCode",
  fallbackNeedle: string,
) {
  if (!(error instanceof PublicApiError)) {
    return null;
  }

  const detail = error.details?.find((item) => item.path === field);
  const detailMessage = detail?.message;

  if (typeof detailMessage === "string" && detailMessage.trim()) {
    return detailMessage;
  }

  return error.message.toLowerCase().includes(fallbackNeedle)
    ? error.message
    : null;
}

export function CheckoutForm({
  outletCode,
  outletName,
  locale,
  market,
}: CheckoutFormProps) {
  const router = useRouter();
  const { user, isAuthenticated, isPending: authPending } = useAuth();
  const items = useCartStore((s) => s.items);
  const cartSubtotalMinor = useCartSubtotalMinor();
  const cartOutlet = useCartOutletCode();
  const cartMode = normalizeCartMode(useCartMode());
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID(),
  );
  const [fulfillmentType, setFulfillmentType] = useState<"delivery" | "pickup">(
    cartMode.orderTiming === "instant" ? cartMode.fulfillmentType : "delivery",
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [deliveryLatitude, setDeliveryLatitude] = useState<number | null>(null);
  const [deliveryLongitude, setDeliveryLongitude] = useState<number | null>(
    null,
  );
  const [deliveryPinStatus, setDeliveryPinStatus] = useState<
    "idle" | "locating" | "captured" | "unsupported" | "denied" | "error"
  >("idle");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState<
    string | null
  >(null);
  const [checkoutFieldErrors, setCheckoutFieldErrors] =
    useState<CheckoutFieldErrors>({});
  const [hasAppliedDefaultAddress, setHasAppliedDefaultAddress] =
    useState(false);
  const [donationMinor, setDonationMinor] = useState(0);
  const [isNavigatingToOrder, setIsNavigatingToOrder] = useState(false);
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(
    null,
  );
  const [couponsExpanded, setCouponsExpanded] = useState(false);
  const [giftCardCodeInput, setGiftCardCodeInput] = useState("");
  const [appliedGiftCardCodes, setAppliedGiftCardCodes] = useState<string[]>(
    [],
  );
  const [giftCardsExpanded, setGiftCardsExpanded] = useState(false);
  const [breakdownExpanded, setBreakdownExpanded] = useState(false);
  const [paymentChoice, setPaymentChoice] = useState<"online" | "handoff">(
    "online",
  );
  const [onlinePayment, setOnlinePayment] = useState<{
    orderPublicId: string;
    trackingUrl: string;
    intent: PublicPaymentIntentDto;
    amountMinor: number;
    currencyCode: string;
  } | null>(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const onlinePaymentPanelRef = useRef<HTMLDivElement | null>(null);
  const revealedPaymentIntentRef = useRef<string | null>(null);
  const savedAddressesQuery = useAccountSavedAddresses({
    market,
    enabled: isAuthenticated,
  });
  const promoCodesQuery = useAccountPromoCodes({
    market,
    enabled: isAuthenticated,
  });
  const giftCardsQuery = useAccountGiftCards({
    market,
    enabled: isAuthenticated,
  });
  const deliveryServiceability = useServiceability();
  const checkDeliveryServiceability = deliveryServiceability.mutate;
  const savedAddresses = useMemo(
    () => savedAddressesQuery.data?.addresses ?? [],
    [savedAddressesQuery.data?.addresses],
  );
  const selectedSavedAddress =
    savedAddresses.find((address) => address.id === selectedSavedAddressId) ??
    null;
  const selectedSavedAddressLatitude =
    typeof selectedSavedAddress?.latitude === "number"
      ? selectedSavedAddress.latitude
      : undefined;
  const selectedSavedAddressLongitude =
    typeof selectedSavedAddress?.longitude === "number"
      ? selectedSavedAddress.longitude
      : undefined;
  const inlineAddressHasCoordinates =
    typeof deliveryLatitude === "number" &&
    typeof deliveryLongitude === "number";
  const deliveryRequestLatitude = selectedSavedAddressId
    ? selectedSavedAddressLatitude
    : inlineAddressHasCoordinates
      ? deliveryLatitude
      : undefined;
  const deliveryRequestLongitude = selectedSavedAddressId
    ? selectedSavedAddressLongitude
    : inlineAddressHasCoordinates
      ? deliveryLongitude
      : undefined;
  const deliveryRequestHasCoordinates =
    typeof deliveryRequestLatitude === "number" &&
    typeof deliveryRequestLongitude === "number";
  const deliveryPostalCodeForCheck = selectedSavedAddressId
    ? formatPostalCodeInput(
        selectedSavedAddress?.postalCode ?? "",
        market,
      ).trim()
    : formatPostalCodeInput(postalCode, market).trim();
  const selectedSavedAddressDeliveryAddress = useMemo(
    () =>
      selectedSavedAddress
        ? {
            line1: selectedSavedAddress.addressLine1,
            line2: selectedSavedAddress.addressLine2,
            city: selectedSavedAddress.city ?? undefined,
            postalCode: selectedSavedAddress.postalCode,
            instructions: selectedSavedAddress.deliveryInstructions,
          }
        : undefined,
    [selectedSavedAddress],
  );

  function captureDeliveryPin() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setDeliveryPinStatus("unsupported");
      return;
    }

    setDeliveryPinStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDeliveryLatitude(position.coords.latitude);
        setDeliveryLongitude(position.coords.longitude);
        setDeliveryPinStatus("captured");
      },
      (error) => {
        setDeliveryPinStatus(
          error.code === error.PERMISSION_DENIED ? "denied" : "error",
        );
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 },
    );
  }

  useEffect(() => {
    if (cartMode.orderTiming === "instant") {
      setFulfillmentType(cartMode.fulfillmentType);
    }
  }, [cartMode.fulfillmentType, cartMode.orderTiming]);

  useEffect(() => {
    if (!user) return;

    setCustomerName((current) => current || user.name || "");
    setCustomerEmail((current) => current || user.email || "");
  }, [user]);

  useEffect(() => {
    if (authPending || isAuthenticated) return;

    setAppliedCouponCode(null);
    setCouponCodeInput("");
    setAppliedGiftCardCodes([]);
    setGiftCardCodeInput("");
  }, [authPending, isAuthenticated]);

  useEffect(() => {
    if (hasAppliedDefaultAddress || fulfillmentType !== "delivery") {
      return;
    }

    const defaultAddress = savedAddresses.find((address) => address.isDefault);
    if (!defaultAddress) {
      return;
    }

    setSelectedSavedAddressId(defaultAddress.id);
    setCustomerName((current) => current || defaultAddress.recipientName);
    setCustomerPhone((current) => current || defaultAddress.phone || "");
    setHasAppliedDefaultAddress(true);
  }, [fulfillmentType, hasAppliedDefaultAddress, savedAddresses]);

  useEffect(() => {
    if (
      !selectedSavedAddressId ||
      savedAddresses.some((address) => address.id === selectedSavedAddressId)
    ) {
      return;
    }

    setSelectedSavedAddressId(null);
  }, [savedAddresses, selectedSavedAddressId]);

  useEffect(() => {
    if (selectedSavedAddressId !== null) {
      return;
    }

    setDeliveryLatitude(null);
    setDeliveryLongitude(null);
    setDeliveryPinStatus("idle");
  }, [addressLine1, addressLine2, city, postalCode, selectedSavedAddressId]);

  useEffect(() => {
    if (
      fulfillmentType !== "delivery" ||
      deliveryPostalCodeForCheck.length < 2
    ) {
      return;
    }

    const timeout = window.setTimeout(() => {
      checkDeliveryServiceability({
        outletCode,
        postalCode: deliveryPostalCodeForCheck,
        latitude: deliveryRequestHasCoordinates
          ? deliveryRequestLatitude
          : undefined,
        longitude: deliveryRequestHasCoordinates
          ? deliveryRequestLongitude
          : undefined,
      });
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [
    deliveryPostalCodeForCheck,
    deliveryRequestHasCoordinates,
    deliveryRequestLatitude,
    deliveryRequestLongitude,
    checkDeliveryServiceability,
    fulfillmentType,
    outletCode,
  ]);

  const requestItems = useMemo(
    () =>
      items.map(({ menuItemId, preOrderSlotItemId, quantity, note }) => ({
        menuItemId,
        preOrderSlotItemId: preOrderSlotItemId ?? undefined,
        quantity,
        note,
      })),
    [items],
  );
  const preOrderSlotId =
    cartMode.orderTiming === "pre_order"
      ? (items.find((item) => item.preOrderSlotId)?.preOrderSlotId ?? undefined)
      : undefined;
  const preOrderSlotItemId =
    cartMode.orderTiming === "pre_order"
      ? (items.find((item) => item.preOrderSlotItemId)?.preOrderSlotItemId ??
        undefined)
      : undefined;
  const preOrderContextComplete =
    cartMode.orderTiming !== "pre_order" ||
    Boolean(cartMode.date && cartMode.slot && cartMode.preOrderMode);

  const customerNameComplete = customerName.trim().length >= 2;
  const customerPhoneComplete = customerPhone.trim().length >= 6;
  const customerEmailComplete = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    customerEmail.trim(),
  );
  const contactComplete =
    customerNameComplete && customerPhoneComplete && customerEmailComplete;
  const deliveryComplete =
    fulfillmentType === "pickup" ||
    Boolean(selectedSavedAddressId) ||
    (addressLine1.trim().length >= 3 &&
      city.trim().length >= 2 &&
      deliveryPostalCodeForCheck.length >= 2);
  const quoteBody = useMemo<PublicCheckoutQuoteRequest>(
    () => ({
      outletCode,
      orderTiming: cartMode.orderTiming,
      fulfillmentType,
      preOrderSlotId,
      preOrderSlotItemId,
      preOrderMode:
        cartMode.orderTiming === "pre_order"
          ? (cartMode.preOrderMode ?? undefined)
          : undefined,
      fulfillmentDate:
        cartMode.orderTiming === "pre_order"
          ? (cartMode.date ?? undefined)
          : undefined,
      customer: {
        name: customerName,
        phone: customerPhone,
        email: customerEmail,
      },
      savedAddressId:
        fulfillmentType === "delivery" && selectedSavedAddressId
          ? selectedSavedAddressId
          : undefined,
      latitude:
        fulfillmentType === "delivery" && deliveryRequestHasCoordinates
          ? deliveryRequestLatitude
          : undefined,
      longitude:
        fulfillmentType === "delivery" && deliveryRequestHasCoordinates
          ? deliveryRequestLongitude
          : undefined,
      deliveryAddress:
        fulfillmentType === "delivery"
          ? (selectedSavedAddressDeliveryAddress ?? {
              line1: addressLine1,
              line2: addressLine2 || null,
              city,
              postalCode: deliveryPostalCodeForCheck,
              instructions: deliveryInstructions || null,
            })
          : undefined,
      items: requestItems,
      donationMinor: donationMinor > 0 ? donationMinor : undefined,
      couponCode: isAuthenticated
        ? (appliedCouponCode ?? undefined)
        : undefined,
      giftCardCodes:
        isAuthenticated && appliedGiftCardCodes.length
          ? appliedGiftCardCodes
          : undefined,
    }),
    [
      addressLine1,
      addressLine2,
      appliedCouponCode,
      appliedGiftCardCodes,
      cartMode.date,
      city,
      customerEmail,
      customerName,
      customerPhone,
      deliveryInstructions,
      deliveryPostalCodeForCheck,
      deliveryRequestHasCoordinates,
      deliveryRequestLatitude,
      deliveryRequestLongitude,
      donationMinor,
      fulfillmentType,
      isAuthenticated,
      outletCode,
      preOrderSlotId,
      preOrderSlotItemId,
      cartMode.orderTiming,
      cartMode.preOrderMode,
      requestItems,
      selectedSavedAddressId,
      selectedSavedAddressDeliveryAddress,
    ],
  );

  const quote = usePublicCheckoutQuote({
    enabled:
      cartOutlet === outletCode &&
      requestItems.length > 0 &&
      preOrderContextComplete,
    body: quoteBody,
  });
  const createOrder = usePublicOrderCreate();
  const createPaymentIntent = usePublicPaymentIntentCreate();

  const quoteDonationOption = quote.data?.donationOption ?? null;

  useEffect(() => {
    if (!quoteDonationOption) {
      return;
    }
    if (
      donationMinor !== 0 &&
      !quoteDonationOption.allowedAmountsMinor.includes(donationMinor)
    ) {
      setDonationMinor(0);
    }
  }, [quoteDonationOption, donationMinor]);

  useEffect(() => {
    const clientSecret = onlinePayment?.intent.clientSecret;

    if (!clientSecret || revealedPaymentIntentRef.current === clientSecret) {
      return;
    }

    revealedPaymentIntentRef.current = clientSecret;

    const frame = window.requestAnimationFrame(() => {
      onlinePaymentPanelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      onlinePaymentPanelRef.current?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [onlinePayment?.intent.clientSecret]);

  const isCreatingOnlinePayment =
    createOrder.isPending || createPaymentIntent.isPending;

  if (isCreatingOnlinePayment || isNavigatingToOrder) {
    return (
      <div className="mx-auto w-full max-w-md py-16">
        <div className="flex flex-col items-center gap-3 text-center">
          <RefreshCw className="size-6 animate-spin text-primary" />
          <p className="text-lg text-muted-foreground">
            {createPaymentIntent.isPending
              ? "Preparing secure payment…"
              : isNavigatingToOrder
                ? "Taking you to your order…"
                : "Placing your order…"}
          </p>
        </div>
        <div className="mt-8 space-y-4">
          <div className="h-28 animate-pulse rounded-3xl bg-primary/5" />
          <div className="h-20 animate-pulse rounded-3xl bg-primary/5" />
          <div className="h-12 w-2/3 animate-pulse rounded-full bg-primary/5" />
        </div>
      </div>
    );
  }

  if (!items.length || cartOutlet !== outletCode) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
        <p className="text-lg text-muted-foreground">Your cart is empty</p>
        <Button asChild className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90">
          <Link href={`/outlets/${outletCode}`}>
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to menu
          </Link>
        </Button>
      </div>
    );
  }

  const isPreorderCart = cartMode.orderTiming === "pre_order";

  if (isPreorderCart && !isAuthenticated) {
    if (authPending) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <RefreshCw className="size-6 animate-spin text-primary" />
          <p className="text-lg text-muted-foreground">Loading checkout…</p>
        </div>
      );
    }

    const loginHref = `/login?callbackURL=${encodeURIComponent(
      `/outlets/${outletCode}/checkout`,
    )}`;

    return (
      <div className="mx-auto max-w-xl py-12">
        <section className="rounded-3xl border border-violet-200 bg-violet-50 p-8 text-center text-violet-950">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">
            Pre-order
          </p>
          <h1 className="mt-2 text-2xl font-extrabold">
            Sign in to place a pre-order
          </h1>
          <p className="mt-3 text-sm text-violet-900">
            Pre-orders need an account so you can track your booking and manage
            it later. Your cart is saved — sign in and you’ll come right back to
            checkout. Delivery and take away are still available as a guest.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button asChild className="h-11 rounded-2xl text-primary-foreground">
              <Link href={loginHref}>Sign in to continue</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-2xl border-violet-300"
            >
              <Link href={`/outlets/${outletCode}`}>
                <ArrowLeft className="mr-1.5 size-4" />
                Back to menu
              </Link>
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const currency = quote.data?.currencyCode ?? items[0]?.currency ?? "INR";
  // Server-validated per-line prices for the editable items list. Plain maps
  // (not memoized) since we are past this component's early returns.
  const checkoutValidatedLines = new Map<string, ValidatedCartLine>(
    (quote.data?.cart.lines ?? []).map((line) => [
      line.menuItemId,
      {
        unitPriceMinor: line.unitPriceMinor,
        lineTotalMinor: line.lineTotalMinor,
      },
    ]),
  );
  const checkoutUnavailableIds = new Set(
    (quote.data?.cart.unavailableItems ?? []).map((item) => item.menuItemId),
  );
  const modeDisplayLabel = cartModeDisplayLabel(cartMode);
  const quoteReady = quote.data?.canPlaceOrder === true;
  const quoteRefreshing = quote.isFetching;
  const deliveryServiceabilityResult =
    fulfillmentType === "delivery"
      ? quoteRefreshing
        ? null
        : (quote.data?.serviceability ?? deliveryServiceability.data ?? null)
      : null;
  const deliveryAreaChecked = Boolean(
    fulfillmentType === "delivery" && deliveryPostalCodeForCheck.length >= 2,
  );
  const deliveryAreaServiceable =
    deliveryServiceabilityResult?.serviceable === true;
  const deliveryAreaBlocked =
    deliveryAreaChecked && deliveryServiceabilityResult?.serviceable === false;
  const deliveryPinMessage = getDeliveryPinMessage(
    deliveryPinStatus,
    deliveryRequestHasCoordinates,
  );
  const onlinePaymentAvailable = market === "UK" && Boolean(stripePromise);
  const selectedPaymentChoice = onlinePaymentAvailable
    ? paymentChoice
    : "handoff";
  const canSubmitOrder =
    quoteReady && !quoteRefreshing && contactComplete && deliveryComplete;
  const couponQuoteError = appliedCouponCode
    ? getPublicApiFieldError(quote.error, "couponCode", "coupon")
    : null;
  const giftCardQuoteError = appliedGiftCardCodes.length
    ? getPublicApiFieldError(quote.error, "giftCardCode", "gift card")
    : null;
  const quoteBlockedByAppliedCode = Boolean(
    couponQuoteError || giftCardQuoteError,
  );
  const submitBlockedReason = (() => {
    if (quoteRefreshing)
      return "Refreshing your checkout total before placement.";
    if (!quoteReady) {
      if (quoteBlockedByAppliedCode) {
        return "Remove or correct the invalid promo or gift card code before placing the order.";
      }
      return "Wait for your checkout total to update before placing the order.";
    }
    return null;
  })();
  const handoffPaymentMethod: PublicOrderCreateRequest["paymentMethod"] =
    fulfillmentType === "delivery" ? "cod" : "pay_at_pickup";
  const displayedSubtotalMinor =
    quote.data?.totals.subtotalMinor ?? cartSubtotalMinor;
  const displayedDeliveryFeeMinor = quote.data?.totals.deliveryFeeMinor ?? 0;
  const displayedTaxMinor = quote.data?.totals.taxMinor ?? 0;
  const displayedFeeMinor = quote.data?.totals.feeMinor ?? 0;
  const displayedDiscountMinor = quote.data?.totals.discountMinor ?? 0;
  const displayedGiftCardMinor = quote.data?.totals.giftCardMinor ?? 0;
  const displayedPayNowMinor = quote.data?.preOrder?.payNowMinor ?? 0;
  const displayedBalanceDueMinor = quote.data?.totals.balanceDueMinor ?? 0;
  const displayedDonationMinor = quote.data?.totals.donationMinor ?? 0;
  const displayedTotalMinor =
    quote.data?.totals.totalMinor ??
    Math.max(
      0,
      displayedSubtotalMinor +
        displayedDeliveryFeeMinor +
        displayedTaxMinor -
        displayedDiscountMinor +
        displayedFeeMinor +
        displayedDonationMinor,
    );
  // When gift card credit (or a fully-discounted total) leaves nothing to pay
  // now, there is no payment to collect — skip the payment-method choice and
  // settle the order as a handoff so no online intent is created.
  const noPaymentDue =
    quoteReady && displayedBalanceDueMinor <= 0 && displayedPayNowMinor <= 0;
  const paymentMethod: PublicOrderCreateRequest["paymentMethod"] = noPaymentDue
    ? handoffPaymentMethod
    : selectedPaymentChoice === "online"
      ? "online"
      : handoffPaymentMethod;
  const discountAdjustments =
    quote.data?.adjustments.filter((line) => line.kind === "discount") ?? [];
  const feeAdjustments =
    quote.data?.adjustments.filter((line) => line.kind === "fee") ?? [];
  const taxAdjustments =
    quote.data?.adjustments.filter((line) => line.kind === "tax") ?? [];
  const donationAdjustments =
    quote.data?.adjustments.filter((line) => line.kind === "donation") ?? [];
  const couponAccepted =
    Boolean(appliedCouponCode) && displayedDiscountMinor > 0;
  const couponRejected =
    Boolean(appliedCouponCode) &&
    quote.data !== undefined &&
    displayedDiscountMinor === 0;
  const couponErrorMessage =
    couponQuoteError ??
    (couponRejected
      ? `${appliedCouponCode} could not be applied to this cart.`
      : null);
  const giftCardRejected =
    appliedGiftCardCodes.length > 0 &&
    quote.data !== undefined &&
    displayedGiftCardMinor === 0;
  const giftCardErrorMessage =
    giftCardQuoteError ??
    (giftCardRejected ? "This gift card could not be redeemed." : null);
  const maskCode = (code: string) =>
    code.length <= 4 ? code : `••••${code.slice(-4)}`;
  const preOrderSummary = quote.data?.preOrder ?? null;
  const preOrderModeLabel =
    cartMode.preOrderMode === "advance"
      ? "Advance booking"
      : cartMode.preOrderMode === "pay_later"
        ? "Pay later booking"
        : "Preorder booking";
  const paymentType = isPreorderCart
    ? cartMode.preOrderMode === "advance"
      ? "advance"
      : "remaining"
    : "full";
  const preOrderFulfillmentLabel = preOrderSummary
    ? `${preOrderSummary.fulfillmentDate} · ${preOrderSummary.slotName}`
    : cartMode.date && cartMode.slot
      ? `${cartMode.date} · ${cartMode.slot}`
      : "Fulfilment window not selected";
  const paymentReturnUrl = onlinePayment
    ? `${
        typeof window === "undefined" ? "" : window.location.origin
      }/pay?order=${encodeURIComponent(
        onlinePayment.orderPublicId,
      )}&status=processing`
    : "";

  const normalizedAppliedCouponCode = appliedCouponCode?.toUpperCase() ?? "";
  const availableCoupons = (promoCodesQuery.data?.promoCodes ?? []).filter(
    (promo) => promo.code.toUpperCase() !== normalizedAppliedCouponCode,
  );
  const appliedGiftCardCodeKeys = new Set(
    appliedGiftCardCodes.map((code) => code.toUpperCase()),
  );
  const availableGiftCards = (giftCardsQuery.data?.giftCards ?? []).filter(
    (card) => !appliedGiftCardCodeKeys.has(card.code.toUpperCase()),
  );
  const visibleCoupons = couponsExpanded
    ? availableCoupons
    : availableCoupons.slice(0, collapsedSavedOfferCount);
  const hiddenCouponCount = Math.max(
    availableCoupons.length - collapsedSavedOfferCount,
    0,
  );
  const visibleGiftCards = giftCardsExpanded
    ? availableGiftCards
    : availableGiftCards.slice(0, collapsedSavedOfferCount);
  const hiddenGiftCardCount = Math.max(
    availableGiftCards.length - collapsedSavedOfferCount,
    0,
  );
  const guestOffersDisabled = !authPending && !isAuthenticated;
  const loginHref = `/login?callbackURL=${encodeURIComponent(
    `/outlets/${outletCode}/checkout`,
  )}`;

  const promotionsCard = (
    <section
      className={`relative overflow-hidden rounded-3xl border p-5 shadow-xs ${
        guestOffersDisabled
          ? "border-border bg-gradient-to-br from-muted/70 via-card to-muted/40 text-muted-foreground"
          : "border-primary-100 bg-gradient-to-br from-card via-card to-primary-50/70"
      }`}
    >
      <div
        className={`pointer-events-none absolute -right-10 -top-12 size-32 rounded-full blur-2xl ${
          guestOffersDisabled ? "bg-muted-foreground/10" : "bg-primary/10"
        }`}
      />
      <p
        className={`relative flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] ${
          guestOffersDisabled ? "text-muted-foreground" : "text-primary"
        }`}
      >
        <Sparkles className="size-3.5" aria-hidden="true" />
        Offers & payment credit
      </p>
      <h2 className="relative mt-1 text-xl font-extrabold text-foreground">
        Promo / gift card
      </h2>

      {guestOffersDisabled ? (
        <div className="relative mt-4 rounded-3xl border border-dashed border-border bg-background/60 p-4 shadow-xs">
          <div className="flex gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
              <LockKeyhole className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-foreground">
                Member offers are locked
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Sign in or create an account to use saved coupons, promo codes,
                and gift card credit at checkout.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button asChild size="sm" className="rounded-full">
                  <Link href={loginHref}>Sign in</Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                >
                  <Link href="/signup">Create account</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="relative mt-4 space-y-2">
        <Label htmlFor="couponCode">Promo or corporate code</Label>
        {couponAccepted ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm shadow-xs">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                <TicketPercent className="size-5" aria-hidden="true" />
              </span>
              <span>
                <p className="font-semibold text-emerald-900">
                  {appliedCouponCode} applied
                </p>
                <p className="text-xs text-emerald-800">
                  -{formatMoney(displayedDiscountMinor, currency, locale)} off
                </p>
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setAppliedCouponCode(null);
                setCouponCodeInput("");
              }}
              className="rounded-full"
            >
              Remove
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Input
              id="couponCode"
              value={couponCodeInput}
              onChange={(event) =>
                setCouponCodeInput(event.target.value.toUpperCase())
              }
              placeholder="Enter code"
              autoComplete="off"
              spellCheck={false}
              disabled={guestOffersDisabled}
              className={
                guestOffersDisabled
                  ? "bg-muted text-muted-foreground"
                  : undefined
              }
            />
            <Button
              type="button"
              variant="outline"
              disabled={
                guestOffersDisabled || couponCodeInput.trim().length < 2
              }
              onClick={() => setAppliedCouponCode(couponCodeInput.trim())}
              className="rounded-2xl"
            >
              Apply
            </Button>
          </div>
        )}
        {isAuthenticated && !couponAccepted && availableCoupons.length ? (
          <div className="space-y-2 rounded-3xl border border-primary-100/80 bg-background/70 p-3 shadow-xs backdrop-blur-sm">
            <p className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <TicketPercent
                className="size-4 text-primary"
                aria-hidden="true"
              />
              Your coupons
            </p>
            {visibleCoupons.map((promo) => (
              <button
                key={promo.id}
                type="button"
                onClick={() => {
                  setCouponCodeInput(promo.code);
                  setAppliedCouponCode(promo.code);
                }}
                className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-primary-100 bg-card px-4 py-3 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <TicketPercent className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-foreground">
                      {promo.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {describePromoBenefit(promo, currency, locale)}
                      {promo.minimumOrderMinor
                        ? ` · Min ${formatMoney(
                            promo.minimumOrderMinor,
                            currency,
                            locale,
                          )}`
                        : ""}
                    </span>
                  </span>
                </span>
                <Badge
                  variant="outline"
                  className="shrink-0 rounded-full border-dashed bg-primary/5 px-2.5 py-1 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-primary"
                >
                  {promo.code}
                </Badge>
              </button>
            ))}
            {hiddenCouponCount > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCouponsExpanded((current) => !current)}
                className="h-auto rounded-full border border-primary-100 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 hover:text-primary"
                aria-expanded={couponsExpanded}
              >
                {couponsExpanded
                  ? "Show less"
                  : `View all (+${hiddenCouponCount} more)`}
              </Button>
            ) : null}
          </div>
        ) : null}
        {couponErrorMessage ? (
          <p
            aria-live="polite"
            className="text-xs font-medium text-destructive"
          >
            {couponErrorMessage}{" "}
            <button
              type="button"
              className="underline"
              onClick={() => {
                setAppliedCouponCode(null);
                setCouponCodeInput("");
              }}
            >
              Clear
            </button>
          </p>
        ) : null}
      </div>

      <div className="relative mt-5 space-y-2">
        <Label htmlFor="giftCardCode">Gift card code</Label>
        {appliedGiftCardCodes.length ? (
          <div className="space-y-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                  <Gift className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <p className="font-semibold text-emerald-900">
                    {appliedGiftCardCodes.length} gift card
                    {appliedGiftCardCodes.length === 1 ? "" : "s"} applied
                  </p>
                  <p className="text-xs text-emerald-800">
                    -{formatMoney(displayedGiftCardMinor, currency, locale)}{" "}
                    redeemed
                  </p>
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAppliedGiftCardCodes([]);
                  setGiftCardCodeInput("");
                }}
                className="rounded-full"
              >
                Clear all
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {appliedGiftCardCodes.map((code) => (
                <Badge
                  key={code}
                  variant="outline"
                  className="gap-1 rounded-full border-emerald-300 bg-white/70 px-2.5 py-1 text-emerald-900"
                >
                  {maskCode(code)}
                  <button
                    type="button"
                    className="font-bold"
                    onClick={() =>
                      setAppliedGiftCardCodes((current) =>
                        current.filter(
                          (appliedCode) =>
                            appliedCode.toUpperCase() !== code.toUpperCase(),
                        ),
                      )
                    }
                    aria-label={`Remove gift card ${maskCode(code)}`}
                  >
                    x
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        ) : null}
        <div className="flex gap-2">
          <Input
            id="giftCardCode"
            value={giftCardCodeInput}
            onChange={(event) =>
              setGiftCardCodeInput(event.target.value.toUpperCase())
            }
            placeholder="Enter gift card code"
            autoComplete="off"
            spellCheck={false}
            disabled={guestOffersDisabled}
            className={
              guestOffersDisabled ? "bg-muted text-muted-foreground" : undefined
            }
          />
          <Button
            type="button"
            variant="outline"
            disabled={
              guestOffersDisabled || giftCardCodeInput.trim().length < 2
            }
            onClick={() => {
              const nextCode = giftCardCodeInput.trim();
              setAppliedGiftCardCodes((current) =>
                current.some(
                  (code) => code.toUpperCase() === nextCode.toUpperCase(),
                )
                  ? current
                  : [...current, nextCode],
              );
              setGiftCardCodeInput("");
            }}
            className="rounded-2xl"
          >
            Apply
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Any remaining gift card balance stays on the card for later.
        </p>
        {isAuthenticated && availableGiftCards.length ? (
          <div className="space-y-2 rounded-3xl border border-primary-100/80 bg-background/70 p-3 shadow-xs backdrop-blur-sm">
            <p className="flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <Gift className="size-4 text-primary" aria-hidden="true" />
              Your gift cards
            </p>
            {visibleGiftCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setGiftCardCodeInput("");
                  setAppliedGiftCardCodes((current) => [...current, card.code]);
                }}
                className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-primary-100 bg-card px-4 py-3 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <Gift className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-foreground">
                      {formatMoney(
                        card.currentBalanceMinor,
                        card.currencyCode,
                        locale,
                      )}{" "}
                      balance
                    </span>
                    <span className="mt-0.5 block font-mono text-xs text-muted-foreground">
                      {maskCode(card.code)}
                    </span>
                  </span>
                </span>
                <Badge
                  variant="outline"
                  className="shrink-0 rounded-full bg-primary/5 px-2.5 py-1 text-[0.7rem] uppercase tracking-[0.08em] text-primary"
                >
                  Use
                </Badge>
              </button>
            ))}
            {hiddenGiftCardCount > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setGiftCardsExpanded((current) => !current)}
                className="h-auto rounded-full border border-primary-100 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 hover:text-primary"
                aria-expanded={giftCardsExpanded}
              >
                {giftCardsExpanded
                  ? "Show less"
                  : `View all (+${hiddenGiftCardCount} more)`}
              </Button>
            ) : null}
          </div>
        ) : null}
        {giftCardErrorMessage ? (
          <p
            aria-live="polite"
            className="text-xs font-medium text-destructive"
          >
            {giftCardErrorMessage}{" "}
            <button
              type="button"
              className="underline"
              onClick={() => {
                setAppliedGiftCardCodes([]);
                setGiftCardCodeInput("");
              }}
            >
              Clear
            </button>
          </p>
        ) : null}
      </div>
    </section>
  );

  const donationCard = quoteDonationOption ? (
    <section className="rounded-3xl border border-primary-100 bg-card p-4 shadow-xs">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-600">
          <Heart className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-foreground">
            {quoteDonationOption.name}
          </p>
          <p className="text-xs text-muted-foreground">
            100% goes to the cause, added on top.
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setDonationMinor(0)}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
            donationMinor === 0
              ? "border-primary bg-primary text-primary-foreground"
              : "border-primary-100 bg-background text-foreground hover:border-primary/50"
          }`}
        >
          No, thanks
        </button>
        {quoteDonationOption.allowedAmountsMinor.map((amount) => {
          const selected = donationMinor === amount;

          return (
            <button
              key={amount}
              type="button"
              onClick={() => setDonationMinor(selected ? 0 : amount)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-primary-100 bg-background text-foreground hover:border-primary/50"
              }`}
            >
              {formatMoney(amount, quoteDonationOption.currencyCode, locale)}
            </button>
          );
        })}
      </div>
    </section>
  ) : null;

  async function placeOrder() {
    const fieldErrors = validateCheckoutFields({
      customerName,
      customerPhone,
      customerEmail,
      fulfillmentType,
      isAuthenticated,
      savedAddressesCount: savedAddresses.length,
      selectedSavedAddressId,
      addressLine1,
      addressLine2,
      city,
      postalCode: deliveryPostalCodeForCheck,
      deliveryInstructions,
    });
    setCheckoutFieldErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    if (
      !canSubmitOrder ||
      createOrder.isPending ||
      createPaymentIntent.isPending
    ) {
      return;
    }

    const orderBody: PublicOrderCreateRequest = {
      outletCode,
      orderTiming: cartMode.orderTiming,
      fulfillmentType,
      preOrderSlotId,
      preOrderSlotItemId,
      preOrderMode:
        cartMode.orderTiming === "pre_order"
          ? (cartMode.preOrderMode ?? undefined)
          : undefined,
      fulfillmentDate:
        cartMode.orderTiming === "pre_order"
          ? (cartMode.date ?? undefined)
          : undefined,
      customer: {
        name: customerName,
        phone: customerPhone,
        email: customerEmail,
      },
      savedAddressId:
        fulfillmentType === "delivery" && selectedSavedAddressId
          ? selectedSavedAddressId
          : undefined,
      latitude:
        fulfillmentType === "delivery" && deliveryRequestHasCoordinates
          ? deliveryRequestLatitude
          : undefined,
      longitude:
        fulfillmentType === "delivery" && deliveryRequestHasCoordinates
          ? deliveryRequestLongitude
          : undefined,
      deliveryAddress:
        fulfillmentType === "delivery" && !selectedSavedAddressId
          ? {
              line1: addressLine1,
              line2: addressLine2 || null,
              city,
              postalCode: deliveryPostalCodeForCheck,
              instructions: deliveryInstructions || null,
            }
          : undefined,
      items: requestItems,
      donationMinor: donationMinor > 0 ? donationMinor : undefined,
      couponCode: isAuthenticated
        ? (appliedCouponCode ?? undefined)
        : undefined,
      giftCardCodes:
        isAuthenticated && appliedGiftCardCodes.length
          ? appliedGiftCardCodes
          : undefined,
      paymentMethod,
      customerNote: null,
    };

    try {
      const order = await createOrder.mutateAsync({
        idempotencyKey,
        body: orderBody,
      });

      setIdempotencyKey(crypto.randomUUID());
      if (paymentMethod === "online" && order.payment.amountMinor > 0) {
        const intent = await createPaymentIntent.mutateAsync({
          idempotencyKey: `${idempotencyKey}:payment-intent`,
          body: {
            orderPublicId: order.publicId,
            paymentType,
            amountMinor: order.payment.amountMinor,
            currencyCode: order.currencyCode,
          },
        });

        setOnlinePayment({
          orderPublicId: order.publicId,
          trackingUrl: order.trackingUrl,
          intent,
          amountMinor: order.payment.amountMinor,
          currencyCode: order.currencyCode,
        });
        return;
      }

      setIsNavigatingToOrder(true);
      router.push(order.trackingUrl);
      clearCart();
    } catch {
      // React Query owns the rendered error state; keep the idempotency key for retry.
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="space-y-4">
        <header className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
            <Link href={`/outlets/${outletCode}`}>
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Checkout
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold leading-tight">
                {outletName}
              </h1>
              <Badge
                variant="outline"
                className={`rounded-full px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-[0.12em] ${cartModeBadgeClass(cartMode)}`}
              >
                {modeDisplayLabel}
              </Badge>
            </div>
          </div>
        </header>

        <section className="rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Your items
            </p>
            {quote.isFetching ? (
              <RefreshCw className="size-4 animate-spin text-muted-foreground" />
            ) : null}
          </div>

          <div className="mt-4">
            <CartItemsEditor
              variant="full"
              validatedLinesById={checkoutValidatedLines}
              unavailableIds={checkoutUnavailableIds}
              currency={currency}
              locale={locale}
            />
          </div>
        </section>

        {quote.isError && !quoteBlockedByAppliedCode ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            We could not update your checkout total right now. Please check your
            details and try again.
          </div>
        ) : null}

        {quote.data?.cart.unavailableItems.length ? (
          <section className="rounded-3xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
            <p className="font-semibold">
              Some items must be removed before checkout can continue.
            </p>
            <div className="mt-3 space-y-2">
              {quote.data.cart.unavailableItems.map((item) => {
                const stored = items.find(
                  (cartItem) => cartItem.menuItemId === item.menuItemId,
                );

                return (
                  <div
                    key={item.menuItemId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-3 py-2"
                  >
                    <div>
                      <p className="font-semibold">
                        {stored?.name ?? "Unavailable item"}
                      </p>
                      <p className="text-xs text-amber-900/80">{item.reason}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeItem(item.menuItemId)}
                      className="rounded-full"
                    >
                      Remove
                    </Button>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {isPreorderCart ? (
          <section className="rounded-3xl border border-violet-200 bg-violet-50 p-5 text-sm text-violet-950">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-700">
              Preorder details
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-violet-950">
              {preOrderFulfillmentLabel}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-violet-200 bg-white/75 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-700">
                  Booking mode
                </p>
                <p className="mt-1 font-semibold">{preOrderModeLabel}</p>
              </div>
              <div className="rounded-2xl border border-violet-200 bg-white/75 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-700">
                  Cancellation
                </p>
                <p className="mt-1 font-semibold">
                  {preOrderSummary?.cancellationLabel ??
                    "Cancellation window will be confirmed with the slot."}
                </p>
              </div>
            </div>
            {!preOrderContextComplete ? (
              <p className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 font-medium text-amber-950">
                Choose a fulfilment date, slot, and booking mode before quoting
                this preorder.
              </p>
            ) : null}
          </section>
        ) : null}

        <section className="rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            {isAuthenticated ? "Contact details" : "Guest details"}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label
                htmlFor="customerName"
                className={
                  checkoutFieldErrors.customerName ? "text-destructive" : undefined
                }
              >
                Name
              </Label>
              <Input
                id="customerName"
                value={customerName}
                onChange={(event) => {
                  setCustomerName(event.target.value);
                  setCheckoutFieldErrors((current) =>
                    clearFieldError(current, "customerName"),
                  );
                }}
                placeholder="Your full name"
                autoComplete="name"
                maxLength={FIELD_LIMITS.personName}
                aria-invalid={Boolean(checkoutFieldErrors.customerName)}
                aria-describedby={
                  checkoutFieldErrors.customerName
                    ? "customerName-error"
                    : undefined
                }
                className={fieldErrorInputClass(
                  Boolean(checkoutFieldErrors.customerName),
                )}
              />
              <FieldError
                id="customerName-error"
                message={checkoutFieldErrors.customerName}
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="customerPhone"
                className={
                  checkoutFieldErrors.customerPhone ? "text-destructive" : undefined
                }
              >
                Phone
              </Label>
              <Input
                id="customerPhone"
                value={customerPhone}
                onChange={(event) => {
                  setCustomerPhone(event.target.value);
                  setCheckoutFieldErrors((current) =>
                    clearFieldError(current, "customerPhone"),
                  );
                }}
                placeholder="Mobile number"
                autoComplete="tel"
                maxLength={FIELD_LIMITS.phone}
                aria-invalid={Boolean(checkoutFieldErrors.customerPhone)}
                aria-describedby={
                  checkoutFieldErrors.customerPhone
                    ? "customerPhone-error"
                    : undefined
                }
                className={fieldErrorInputClass(
                  Boolean(checkoutFieldErrors.customerPhone),
                )}
              />
              <FieldError
                id="customerPhone-error"
                message={checkoutFieldErrors.customerPhone}
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="customerEmail"
                className={
                  checkoutFieldErrors.customerEmail ? "text-destructive" : undefined
                }
              >
                Email
              </Label>
              <Input
                id="customerEmail"
                type="email"
                value={customerEmail}
                onChange={(event) => {
                  setCustomerEmail(event.target.value);
                  setCheckoutFieldErrors((current) =>
                    clearFieldError(current, "customerEmail"),
                  );
                }}
                placeholder="you@example.com"
                autoComplete="email"
                maxLength={FIELD_LIMITS.email}
                aria-invalid={Boolean(checkoutFieldErrors.customerEmail)}
                aria-describedby={
                  checkoutFieldErrors.customerEmail
                    ? "customerEmail-error"
                    : undefined
                }
                className={fieldErrorInputClass(
                  Boolean(checkoutFieldErrors.customerEmail),
                )}
              />
              <FieldError
                id="customerEmail-error"
                message={checkoutFieldErrors.customerEmail}
              />
            </div>
          </div>
        </section>

        {fulfillmentType === "delivery" ? (
          <section className="rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Delivery address
            </p>
            {isAuthenticated ? (
              <div className="mt-4 space-y-3">
                {authPending || savedAddressesQuery.isLoading ? (
                  <CardListSkeleton count={2} height="h-16" />
                ) : savedAddresses.length ? (
                  <div className="space-y-2">
                    {savedAddresses.map((address) => {
                      const selected = address.id === selectedSavedAddressId;

                      return (
                        <label
                          key={address.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 text-sm transition ${
                            selected
                              ? "border-primary bg-primary/5"
                              : "border-primary-100 bg-background hover:border-primary/50"
                          }`}
                        >
                          <input
                            type="radio"
                            name="deliveryAddressMode"
                            checked={selected}
                            onChange={() => {
                              setSelectedSavedAddressId(address.id);
                              setCheckoutFieldErrors((current) =>
                                clearFieldError(current, "savedAddress"),
                              );
                              setCustomerName(
                                (current) => current || address.recipientName,
                              );
                              setCustomerPhone(
                                (current) => current || address.phone || "",
                              );
                            }}
                            className="mt-1 size-4 border-primary-100 accent-primary"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                              {address.label}
                              {address.isDefault ? (
                                <Badge
                                  variant="outline"
                                  className="rounded-full border-primary-100 px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.12em] text-primary"
                                >
                                  Default
                                </Badge>
                              ) : null}
                            </span>
                            <span className="mt-1 block text-muted-foreground">
                              {formatSavedAddress(address)}
                            </span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {address.recipientName}
                              {address.phone ? ` · ${address.phone}` : ""}
                            </span>
                          </span>
                        </label>
                      );
                    })}

                    {selectedSavedAddressId === null ? null : (
                      <button
                        type="button"
                        onClick={() => setSelectedSavedAddressId(null)}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-primary-100 bg-background px-4 py-3 text-sm font-semibold text-primary transition hover:border-primary/50 hover:bg-primary/5"
                      >
                        <Plus className="size-4" />
                        Add a new address
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-primary-100 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
                    No saved addresses yet. Enter a delivery address below.
                  </div>
                )}
                <FieldError message={checkoutFieldErrors.savedAddress} />
              </div>
            ) : null}

            {selectedSavedAddress ? (
              <div className="mt-4 rounded-2xl border border-primary-100 bg-primary/5 p-4 text-sm text-muted-foreground">
                Using {selectedSavedAddress.label} for this delivery. Tap “Add a
                new address” to type a different address.
              </div>
            ) : null}

            {selectedSavedAddressId === null ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label
                    htmlFor="addressLine1"
                    className={
                      checkoutFieldErrors.addressLine1
                        ? "text-destructive"
                        : undefined
                    }
                  >
                    Address line 1
                  </Label>
                  <Input
                    id="addressLine1"
                    value={addressLine1}
                    onChange={(event) => {
                      setAddressLine1(event.target.value);
                      setCheckoutFieldErrors((current) =>
                        clearFieldError(current, "addressLine1"),
                      );
                    }}
                    placeholder="House, street, area"
                    autoComplete="address-line1"
                    disabled={Boolean(selectedSavedAddress)}
                    maxLength={FIELD_LIMITS.addressLine1}
                    aria-invalid={Boolean(checkoutFieldErrors.addressLine1)}
                    aria-describedby={
                      checkoutFieldErrors.addressLine1
                        ? "addressLine1-error"
                        : undefined
                    }
                    className={fieldErrorInputClass(
                      Boolean(checkoutFieldErrors.addressLine1),
                    )}
                  />
                  <FieldError
                    id="addressLine1-error"
                    message={checkoutFieldErrors.addressLine1}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label
                    htmlFor="addressLine2"
                    className={
                      checkoutFieldErrors.addressLine2
                        ? "text-destructive"
                        : undefined
                    }
                  >
                    Address line 2
                  </Label>
                  <Input
                    id="addressLine2"
                    value={addressLine2}
                    onChange={(event) => {
                      setAddressLine2(event.target.value);
                      setCheckoutFieldErrors((current) =>
                        clearFieldError(current, "addressLine2"),
                      );
                    }}
                    placeholder="Apartment, landmark (optional)"
                    autoComplete="address-line2"
                    disabled={Boolean(selectedSavedAddress)}
                    maxLength={FIELD_LIMITS.addressLine2}
                    aria-invalid={Boolean(checkoutFieldErrors.addressLine2)}
                    aria-describedby={
                      checkoutFieldErrors.addressLine2
                        ? "addressLine2-error"
                        : undefined
                    }
                    className={fieldErrorInputClass(
                      Boolean(checkoutFieldErrors.addressLine2),
                    )}
                  />
                  <FieldError
                    id="addressLine2-error"
                    message={checkoutFieldErrors.addressLine2}
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="city"
                    className={
                      checkoutFieldErrors.city ? "text-destructive" : undefined
                    }
                  >
                    City
                  </Label>
                  <Input
                    id="city"
                    value={city}
                    onChange={(event) => {
                      setCity(event.target.value);
                      setCheckoutFieldErrors((current) =>
                        clearFieldError(current, "city"),
                      );
                    }}
                    placeholder="City"
                    autoComplete="address-level2"
                    disabled={Boolean(selectedSavedAddress)}
                    maxLength={FIELD_LIMITS.city}
                    aria-invalid={Boolean(checkoutFieldErrors.city)}
                    aria-describedby={
                      checkoutFieldErrors.city ? "city-error" : undefined
                    }
                    className={fieldErrorInputClass(Boolean(checkoutFieldErrors.city))}
                  />
                  <FieldError id="city-error" message={checkoutFieldErrors.city} />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="postalCode"
                    className={
                      checkoutFieldErrors.postalCode
                        ? "text-destructive"
                        : undefined
                    }
                  >
                    Postal code
                  </Label>
                  <Input
                    id="postalCode"
                    value={postalCode}
                    onChange={(event) => {
                      setPostalCode(
                        formatPostalCodeInput(event.target.value, market),
                      );
                      setCheckoutFieldErrors((current) =>
                        clearFieldError(current, "postalCode"),
                      );
                    }}
                    placeholder="Postcode or pincode"
                    autoComplete="postal-code"
                    disabled={Boolean(selectedSavedAddress)}
                    maxLength={FIELD_LIMITS.postalCode}
                    aria-invalid={Boolean(checkoutFieldErrors.postalCode)}
                    aria-describedby={
                      checkoutFieldErrors.postalCode
                        ? "postalCode-error"
                        : undefined
                    }
                    className={fieldErrorInputClass(
                      Boolean(checkoutFieldErrors.postalCode),
                    )}
                  />
                  <FieldError
                    id="postalCode-error"
                    message={checkoutFieldErrors.postalCode}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label
                    htmlFor="deliveryInstructions"
                    className={
                      checkoutFieldErrors.deliveryInstructions
                        ? "text-destructive"
                        : undefined
                    }
                  >
                    Delivery instructions
                  </Label>
                  <Textarea
                    id="deliveryInstructions"
                    value={deliveryInstructions}
                    onChange={(event) => {
                      setDeliveryInstructions(event.target.value);
                      setCheckoutFieldErrors((current) =>
                        clearFieldError(current, "deliveryInstructions"),
                      );
                    }}
                    placeholder="Gate code, landmark, or handoff notes"
                    rows={3}
                    disabled={Boolean(selectedSavedAddress)}
                    maxLength={FIELD_LIMITS.deliveryInstructions}
                    aria-invalid={Boolean(checkoutFieldErrors.deliveryInstructions)}
                    aria-describedby={
                      checkoutFieldErrors.deliveryInstructions
                        ? "deliveryInstructions-error"
                        : undefined
                    }
                    className={fieldErrorInputClass(
                      Boolean(checkoutFieldErrors.deliveryInstructions),
                    )}
                  />
                  <FieldError
                    id="deliveryInstructions-error"
                    message={checkoutFieldErrors.deliveryInstructions}
                  />
                </div>
              </div>
            ) : null}

            <div className="mt-4 space-y-3">
              {deliveryAreaChecked ? (
                <div
                  className={`rounded-2xl border p-4 text-sm ${
                    deliveryAreaBlocked
                      ? "border-destructive/30 bg-destructive/5 text-destructive"
                      : deliveryAreaServiceable
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "border-primary-100 bg-primary/5 text-muted-foreground"
                  }`}
                >
                  <p className="font-semibold">
                    {deliveryAreaBlocked
                      ? "Delivery unavailable for this address"
                      : deliveryAreaServiceable
                        ? "Delivery area confirmed"
                        : "Checking delivery area"}
                  </p>
                  <p className="mt-1">
                    {deliveryAreaBlocked
                      ? "This postal code is not serviceable from the selected outlet. Try another address or switch to pickup."
                      : deliveryAreaServiceable
                        ? "Your postal code is within this outlet's delivery coverage."
                        : "We'll confirm delivery coverage from your postal code before you place the order."}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-primary-100 bg-primary/5 p-4 text-sm text-muted-foreground">
                  Enter a postal code to confirm delivery coverage.
                </div>
              )}

              {selectedSavedAddressId === null ? (
                <div className="rounded-2xl border border-primary-100 bg-background p-4 text-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-semibold text-foreground">
                        Delivery pin
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        {deliveryPinMessage}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="shrink-0 rounded-2xl"
                      onClick={captureDeliveryPin}
                      disabled={deliveryPinStatus === "locating"}
                    >
                      <LocateFixed className="mr-2 size-4" />
                      {deliveryPinStatus === "locating"
                        ? "Finding pin..."
                        : deliveryRequestHasCoordinates
                          ? "Update pin"
                          : "Use my location"}
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}
      </section>

      <aside className="h-fit space-y-4 lg:sticky lg:top-24">
        {promotionsCard}
        {donationCard}

        <section className="rounded-3xl border border-primary-100 bg-card p-5 shadow-sm">
          <button
            type="button"
            onClick={() => setBreakdownExpanded((current) => !current)}
            aria-expanded={breakdownExpanded}
            className="flex w-full items-center justify-between gap-3 text-left"
          >
            <span className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                Order total
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">
                {breakdownExpanded ? "Hide breakdown" : "View breakdown"}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="text-xl font-extrabold">
                {formatMoney(displayedTotalMinor, currency, locale)}
              </span>
              <ChevronDown
                className={`size-4 text-muted-foreground transition-transform ${
                  breakdownExpanded ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </span>
          </button>

          {breakdownExpanded ? (
            <div className="mt-4 space-y-3 border-t border-primary-100 pt-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-semibold">
                  {formatMoney(displayedSubtotalMinor, currency, locale)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Delivery fee</span>
                <span className="font-semibold">
                  {formatMoney(displayedDeliveryFeeMinor, currency, locale)}
                </span>
              </div>
              {discountAdjustments.length ? (
                discountAdjustments.map((line) => (
                  <div
                    key={line.code}
                    className="flex items-center justify-between"
                  >
                    <span className="text-muted-foreground">{line.name}</span>
                    <span className="font-semibold">
                      -{formatMoney(line.amountMinor, currency, locale)}
                    </span>
                  </div>
                ))
              ) : displayedDiscountMinor > 0 ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Discount</span>
                  <span className="font-semibold">
                    -{formatMoney(displayedDiscountMinor, currency, locale)}
                  </span>
                </div>
              ) : null}
              {feeAdjustments.length ? (
                feeAdjustments.map((line) => (
                  <div
                    key={line.code}
                    className="flex items-center justify-between"
                  >
                    <span className="text-muted-foreground">{line.name}</span>
                    <span className="font-semibold">
                      {formatMoney(line.amountMinor, currency, locale)}
                    </span>
                  </div>
                ))
              ) : displayedFeeMinor > 0 ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Fees</span>
                  <span className="font-semibold">
                    {formatMoney(displayedFeeMinor, currency, locale)}
                  </span>
                </div>
              ) : null}
              {taxAdjustments.length ? (
                taxAdjustments.map((line) => (
                  <div
                    key={line.code}
                    className="flex items-center justify-between"
                  >
                    <span className="text-muted-foreground">{line.name}</span>
                    <span className="font-semibold">
                      {formatMoney(line.amountMinor, currency, locale)}
                    </span>
                  </div>
                ))
              ) : displayedTaxMinor > 0 ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span className="font-semibold">
                    {formatMoney(displayedTaxMinor, currency, locale)}
                  </span>
                </div>
              ) : null}
              {donationAdjustments.length ? (
                donationAdjustments.map((line) => (
                  <div
                    key={line.code}
                    className="flex items-center justify-between"
                  >
                    <span className="text-muted-foreground">{line.name}</span>
                    <span className="font-semibold">
                      {formatMoney(line.amountMinor, currency, locale)}
                    </span>
                  </div>
                ))
              ) : displayedDonationMinor > 0 ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Food bank donation
                  </span>
                  <span className="font-semibold">
                    {formatMoney(displayedDonationMinor, currency, locale)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between border-t border-primary-100 pt-3 text-base">
                <span className="font-semibold">Total</span>
                <span className="text-lg font-extrabold">
                  {formatMoney(displayedTotalMinor, currency, locale)}
                </span>
              </div>
            </div>
          ) : null}

          {displayedGiftCardMinor > 0 || isPreorderCart ? (
            <div className="mt-4 space-y-2 border-t border-primary-100 pt-4 text-sm">
              {displayedGiftCardMinor > 0 ? (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Gift card redemption
                  </span>
                  <span className="font-semibold">
                    -{formatMoney(displayedGiftCardMinor, currency, locale)}
                  </span>
                </div>
              ) : null}
              {isPreorderCart ? (
                <div className="flex items-center justify-between text-base">
                  <span className="font-semibold">Due now</span>
                  <span className="text-lg font-extrabold">
                    {formatMoney(displayedPayNowMinor, currency, locale)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between text-base">
                <span className="font-semibold">Balance due</span>
                <span className="text-lg font-extrabold">
                  {formatMoney(displayedBalanceDueMinor, currency, locale)}
                </span>
              </div>
            </div>
          ) : null}

          {quote.data && !quote.data.totals.minimumOrderMet ? (
            <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              This cart is below the current minimum for {fulfillmentType}:{" "}
              {formatMoney(
                quote.data.totals.minimumOrderMinor,
                currency,
                locale,
              )}
              .
            </div>
          ) : null}

          {noPaymentDue ? (
            <div className="mt-5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="font-semibold">No payment needed</p>
              <p className="mt-1 text-emerald-800">
                {displayedGiftCardMinor > 0
                  ? "Your gift card covers the full amount — nothing is due now. Just place your order."
                  : "Nothing is due for this order. Just place your order."}
              </p>
            </div>
          ) : (
            <div className="mt-5 text-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Payment method
              </p>
              <div className="mt-3 space-y-2.5">
                {onlinePaymentAvailable ? (
                  <label className="flex cursor-pointer items-center gap-2.5 font-medium">
                    <input
                      type="radio"
                      name="paymentChoice"
                      checked={selectedPaymentChoice === "online"}
                      onChange={() => setPaymentChoice("online")}
                      className="size-4 border-primary-100 accent-primary"
                    />
                    Pay online now
                  </label>
                ) : null}

                <label className="flex cursor-pointer items-center gap-2.5 font-medium">
                  <input
                    type="radio"
                    name="paymentChoice"
                    checked={selectedPaymentChoice === "handoff"}
                    onChange={() => setPaymentChoice("handoff")}
                    className="size-4 border-primary-100 accent-primary"
                  />
                  {fulfillmentType === "delivery"
                    ? "Cash on delivery"
                    : "Pay at pickup"}
                </label>
              </div>
            </div>
          )}

          {onlinePayment?.intent.clientSecret && stripePromise ? (
            <div
              ref={onlinePaymentPanelRef}
              tabIndex={-1}
              className="scroll-mt-28 outline-none"
              aria-label="Secure online payment options"
            >
              <Elements
                stripe={stripePromise}
                options={stripeElementsOptions(
                  onlinePayment.intent.clientSecret,
                )}
              >
                <StripePaymentPanel
                  amountMinor={onlinePayment.amountMinor}
                  currencyCode={onlinePayment.currencyCode}
                  locale={locale}
                  returnUrl={paymentReturnUrl}
                  onProcessing={() => {
                    setPaymentProcessing(true);
                    clearCart();
                    router.push(
                      `/pay?order=${encodeURIComponent(
                        onlinePayment.orderPublicId,
                      )}&status=processing`,
                    );
                  }}
                />
              </Elements>
            </div>
          ) : null}

          {paymentProcessing ? (
            <div className="mt-5 rounded-2xl border border-primary-100 bg-primary/5 p-4 text-sm text-muted-foreground">
              Payment confirmation is processing. The order page will update
              once Stripe sends the backend confirmation.
            </div>
          ) : null}

          {createOrder.isError || createPaymentIntent.isError ? (
            <div className="mt-5 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {createOrder.error?.message ||
                createPaymentIntent.error?.message ||
                "We could not place this order. Please retry."}
            </div>
          ) : null}

          <Button
            asChild
            variant="outline"
            className="mt-6 h-11 w-full rounded-2xl"
          >
            <Link href={`/outlets/${outletCode}`}>Back to menu</Link>
          </Button>

          {!quote.data && !quote.isFetching ? (
            <p className="mt-3 text-center text-xs font-medium text-muted-foreground">
              Enter guest details
              {fulfillmentType === "delivery" ? " and delivery address" : ""} to
              update your checkout total.
            </p>
          ) : quote.data?.warnings.length ? (
            <p className="mt-3 text-center text-xs font-medium text-muted-foreground">
              {quote.data.warnings[0]}
            </p>
          ) : null}

          <Button
            type="button"
            disabled={
              !canSubmitOrder ||
              createOrder.isPending ||
              createPaymentIntent.isPending ||
              Boolean(onlinePayment)
            }
            onClick={placeOrder}
            aria-describedby={
              submitBlockedReason ? "checkout-submit-requirement" : undefined
            }
            className="mt-3 h-11 w-full rounded-2xl text-primary-foreground"
          >
            {isPreorderCart
              ? createOrder.isPending || createPaymentIntent.isPending
                ? "Placing preorder..."
                : "Place preorder"
              : createOrder.isPending || createPaymentIntent.isPending
                ? "Placing order..."
                : !noPaymentDue && selectedPaymentChoice === "online"
                  ? "Place order and pay"
                  : "Place order"}
          </Button>
          {submitBlockedReason ? (
            <p
              id="checkout-submit-requirement"
              aria-live="polite"
              className="mt-2 text-center text-xs font-medium text-muted-foreground"
            >
              {submitBlockedReason}
            </p>
          ) : null}
        </section>
      </aside>
    </div>
  );
}

function getDeliveryPinMessage(
  status: "idle" | "locating" | "captured" | "unsupported" | "denied" | "error",
  hasCoordinates: boolean,
) {
  if (hasCoordinates) {
    return "Pin captured. We'll include it for driver navigation, but postal-code coverage remains the delivery check.";
  }

  switch (status) {
    case "locating":
      return "Reading your current location...";
    case "unsupported":
      return "Your browser cannot share location. You can still continue with a serviceable postal code.";
    case "denied":
      return "Location access was denied. You can still continue with a serviceable postal code.";
    case "error":
      return "We couldn't capture your location. You can still continue with a serviceable postal code.";
    case "captured":
    case "idle":
    default:
      return "Optional: share your current location to help the driver find the exact drop-off point.";
  }
}
