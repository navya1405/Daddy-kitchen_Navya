import { prisma, type Market } from "@repo/db";
import type {
  PublicCheckoutQuoteDto,
  PublicCheckoutQuoteRequest,
  PublicServiceabilityResultDto,
} from "@repo/shared";

import { validatePublicCart } from "@/modules/catalog/catalog.service.js";
import {
  calculatePricingTotals,
  getCustomerDonationOption,
} from "@/modules/pricing/pricing.service.js";
import { quoteGiftCardRedemption } from "@/modules/gift-cards/gift-cards.service.js";
import { resolveServiceability } from "@/modules/serviceability/serviceability.service.js";

export type CheckoutQuoteForOrder = PublicCheckoutQuoteDto & {
  orderAdjustmentSnapshots: Awaited<
    ReturnType<typeof calculatePricingTotals>
  >["orderAdjustmentSnapshots"];
  appliedCoupon: Awaited<ReturnType<typeof calculatePricingTotals>>["appliedCoupon"];
};

type DeliveryZoneQuote = {
  id: string;
  type: "postal_code" | "radius" | "polygon";
  feeMinor: number;
  minimumOrderMinor: number;
  estimatedMinutes: number | null;
};

function buildFallbackServiceability(zone: DeliveryZoneQuote): PublicServiceabilityResultDto {
  return {
    serviceable: true,
    zone,
  };
}

async function resolveDefaultDeliveryZone(
  market: Market,
  outletId: string,
): Promise<DeliveryZoneQuote | null> {
  const outlet = await prisma.outlet.findFirst({
    where: {
      id: outletId,
      market,
      isActive: true,
    },
    select: {
      deliveryZones: {
        where: { isActive: true },
        orderBy: [{ isDefault: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          type: true,
          feeMinor: true,
          minimumOrderMinor: true,
          estimatedMinutes: true,
        },
        take: 1,
      },
    },
  });

  return outlet?.deliveryZones[0] ?? null;
}

async function quoteDelivery(
  market: Market,
  body: PublicCheckoutQuoteRequest,
  outletId: string,
): Promise<{
  serviceability: PublicServiceabilityResultDto;
  deliveryFeeMinor: number;
  minimumOrderMinor: number;
  warnings: string[];
}> {
  const warnings: string[] = [];
  const hasCoordinates =
    typeof body.latitude === "number" && typeof body.longitude === "number";

  if (hasCoordinates) {
    const serviceability = await resolveServiceability(market, {
      latitude: body.latitude!,
      longitude: body.longitude!,
    });
    const zone = serviceability.zone;
    const servesRequestedOutlet =
      serviceability.serviceable &&
      serviceability.outlet?.code === body.outletCode &&
      zone;

    if (!servesRequestedOutlet) {
      return {
        serviceability: {
          serviceable: false,
          reason: "This address is outside the selected outlet delivery area.",
          outlet: serviceability.outlet ?? null,
          zone: null,
        },
        deliveryFeeMinor: 0,
        minimumOrderMinor: 0,
        warnings: ["Delivery is not available for this address from the selected outlet."],
      };
    }

    return {
      serviceability,
      deliveryFeeMinor: zone.feeMinor,
      minimumOrderMinor: zone.minimumOrderMinor,
      warnings,
    };
  }

  const zone = await resolveDefaultDeliveryZone(market, outletId);

  if (!zone) {
    return {
      serviceability: {
        serviceable: false,
        reason: "No active delivery zone is configured for this outlet.",
        outlet: null,
        zone: null,
      },
      deliveryFeeMinor: 0,
      minimumOrderMinor: 0,
      warnings: ["Delivery is not available for this outlet yet."],
    };
  }

  warnings.push("Delivery area will be confirmed before order placement.");

  return {
    serviceability: buildFallbackServiceability(zone),
    deliveryFeeMinor: zone.feeMinor,
    minimumOrderMinor: zone.minimumOrderMinor,
    warnings,
  };
}

export async function quoteCheckoutForOrder(
  market: Market,
  body: PublicCheckoutQuoteRequest,
  options: { userId?: string | null } = {},
): Promise<CheckoutQuoteForOrder> {
  const cart = await validatePublicCart(market, body.outletCode, {
    orderTiming: "instant",
    fulfillmentType: body.fulfillmentType,
    items: body.items,
  });
  const warnings = cart.unavailableItems.map((item) => item.reason);
  const deliveryQuote =
    body.fulfillmentType === "delivery"
      ? await quoteDelivery(market, body, cart.outlet.id)
      : null;
  const serviceability = deliveryQuote?.serviceability ?? null;
  const deliveryFeeMinor = deliveryQuote?.deliveryFeeMinor ?? 0;
  const minimumOrderMinor = deliveryQuote?.minimumOrderMinor ?? 0;
  const subtotalMinor = cart.subtotalMinor;
  const minimumOrderMet = subtotalMinor >= minimumOrderMinor;
  const [pricing, donationOption] = await Promise.all([
    calculatePricingTotals({
      market,
      currencyCode: cart.currencyCode,
      outletId: cart.outlet.id,
      subtotalMinor,
      cartLines: cart.lines.map((line) => ({
        brandId: line.brandId,
        lineTotalMinor: line.lineTotalMinor,
      })),
      deliveryFeeMinor,
      minimumOrderMinor,
      minimumOrderMet,
      donationMinor: body.donationMinor,
      couponCode: body.couponCode,
      userId: options.userId,
    }),
    getCustomerDonationOption({
      market,
      currencyCode: cart.currencyCode,
    }),
  ]);
  const giftCard = await quoteGiftCardRedemption({
    market,
    currencyCode: cart.currencyCode,
    totalMinor: pricing.totals.totalMinor,
    giftCardCode: body.giftCardCode,
  });
  const giftCardMinor = giftCard?.amountMinor ?? 0;
  const totals = {
    ...pricing.totals,
    giftCardMinor,
    balanceDueMinor: Math.max(0, pricing.totals.totalMinor - giftCardMinor),
  };

  warnings.push(...(deliveryQuote?.warnings ?? []));

  if (!minimumOrderMet) {
    warnings.push("Cart subtotal is below the current minimum order.");
  }

  return {
    outlet: cart.outlet,
    currencyCode: cart.currencyCode,
    fulfillmentType: body.fulfillmentType,
    cart: {
      ...cart,
      minimumOrderMinor,
      minimumOrderMet,
    },
    serviceability,
    totals,
    adjustments: pricing.adjustments,
    donationOption,
    orderAdjustmentSnapshots: pricing.orderAdjustmentSnapshots,
    appliedCoupon: pricing.appliedCoupon,
    warnings,
    canPlaceOrder:
      cart.unavailableItems.length === 0 &&
      minimumOrderMet &&
      (body.fulfillmentType === "pickup" || serviceability?.serviceable === true),
  };
}

export async function quoteCheckout(
  market: Market,
  body: PublicCheckoutQuoteRequest,
): Promise<PublicCheckoutQuoteDto> {
  const {
    orderAdjustmentSnapshots: _orderAdjustmentSnapshots,
    appliedCoupon: _appliedCoupon,
    ...quote
  } = await quoteCheckoutForOrder(market, body);

  return quote;
}
