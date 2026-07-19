import { prisma, type Market } from "@repo/db";
import {
  maxOrderTotalMinorForMarket,
  type PublicCartValidatedLineDto,
  type PublicCheckoutQuoteDto,
  type PublicCheckoutPreOrderDto,
  type PublicCheckoutQuoteRequest,
  type PublicServiceabilityResultDto,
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
  appliedCoupon: Awaited<
    ReturnType<typeof calculatePricingTotals>
  >["appliedCoupon"];
};

type PreOrderSlotItemQuote = {
  id: string;
  depositType: "fixed_amount" | "percentage" | null;
  depositValueMinor: number | null;
  depositBasisPoints: number | null;
};

type PreOrderCheckoutContext = {
  slotId: string;
  slotCode: string;
  slotName: string;
  slotTime: string | null;
  fulfillmentDate: string;
  cancellationWindowHours: number | null;
  cancellationLabel: string | null;
  slotItemsById: Map<string, PreOrderSlotItemQuote>;
};

function parseFulfillmentDate(value: string | undefined): Date | undefined {
  return value ? new Date(`${value}T00:00:00.000Z`) : undefined;
}

function toIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function formatCancellationLabel(hours: number | null): string | null {
  if (hours == null) return null;
  return hours === 1
    ? "Free cancellation until 1 hour before fulfilment"
    : `Free cancellation until ${hours} hours before fulfilment`;
}

function uniqueDefined(values: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(values.filter((value): value is string => Boolean(value))),
  );
}

function lineDepositMinor(
  line: PublicCartValidatedLineDto,
  slotItem: PreOrderSlotItemQuote | undefined,
): number {
  if (!slotItem?.depositType) return 0;

  if (slotItem.depositType === "fixed_amount") {
    return Math.max(0, slotItem.depositValueMinor ?? 0) * line.quantity;
  }

  return Math.max(
    0,
    Math.round(
      (line.lineTotalMinor * (slotItem.depositBasisPoints ?? 0)) / 10_000,
    ),
  );
}

async function resolvePreOrderCheckoutContext(
  market: Market,
  body: PublicCheckoutQuoteRequest,
): Promise<PreOrderCheckoutContext | null> {
  if (body.orderTiming !== "pre_order" || !body.fulfillmentDate) return null;

  const fulfillmentDate = parseFulfillmentDate(body.fulfillmentDate);
  const slotItemIds = uniqueDefined([
    body.preOrderSlotItemId,
    ...body.items.map((item) => item.preOrderSlotItemId),
  ]);
  const slotWhere = {
    fulfillmentDate,
    isActive: true,
    outlet: {
      code: body.outletCode,
      market,
      isActive: true,
    },
  };
  const slotSelect = {
    id: true,
    code: true,
    name: true,
    slotTime: true,
    fulfillmentDate: true,
    cancellationWindowHours: true,
  };
  let slot = body.preOrderSlotId
    ? await prisma.preOrderSlot.findFirst({
        where: {
          id: body.preOrderSlotId,
          ...slotWhere,
        },
        select: slotSelect,
      })
    : null;

  if (!slot && slotItemIds.length > 0) {
    const slotItem = await prisma.preOrderSlotItem.findFirst({
      where: {
        id: { in: slotItemIds },
        isActive: true,
        slot: slotWhere,
      },
      select: {
        slot: { select: slotSelect },
      },
    });

    slot = slotItem?.slot ?? null;
  }

  if (!slot) return null;

  const slotItems = slotItemIds.length
    ? await prisma.preOrderSlotItem.findMany({
        where: {
          id: { in: slotItemIds },
          slotId: slot.id,
          isActive: true,
        },
        select: {
          id: true,
          depositType: true,
          depositValueMinor: true,
          depositBasisPoints: true,
        },
      })
    : [];

  return {
    slotId: slot.id,
    slotCode: slot.code,
    slotName: slot.name,
    slotTime: slot.slotTime,
    fulfillmentDate: toIsoDate(slot.fulfillmentDate),
    cancellationWindowHours: slot.cancellationWindowHours,
    cancellationLabel: formatCancellationLabel(slot.cancellationWindowHours),
    slotItemsById: new Map(slotItems.map((item) => [item.id, item])),
  };
}

function buildPreOrderQuote(input: {
  context: PreOrderCheckoutContext;
  mode: "advance" | "pay_later";
  lines: PublicCartValidatedLineDto[];
  totalMinor: number;
  giftCardMinor: number;
}): PublicCheckoutPreOrderDto {
  if (input.mode === "pay_later") {
    return {
      slotId: input.context.slotId,
      slotCode: input.context.slotCode,
      slotName: input.context.slotName,
      slotTime: input.context.slotTime,
      fulfillmentDate: input.context.fulfillmentDate,
      mode: input.mode,
      payNowMinor: 0,
      paidMinor: 0,
      balanceDueMinor: input.totalMinor,
      cancellationWindowHours: input.context.cancellationWindowHours,
      cancellationLabel: input.context.cancellationLabel,
    };
  }

  const depositMinor = input.lines.reduce((sum, line) => {
    const slotItem = line.preOrderSlotItemId
      ? input.context.slotItemsById.get(line.preOrderSlotItemId)
      : undefined;
    return sum + lineDepositMinor(line, slotItem);
  }, 0);
  const totalAfterGiftCardMinor = Math.max(
    0,
    input.totalMinor - input.giftCardMinor,
  );
  const payNowMinor = Math.min(totalAfterGiftCardMinor, depositMinor);
  const balanceDueMinor = Math.max(
    0,
    input.totalMinor - input.giftCardMinor - payNowMinor,
  );

  return {
    slotId: input.context.slotId,
    slotCode: input.context.slotCode,
    slotName: input.context.slotName,
    slotTime: input.context.slotTime,
    fulfillmentDate: input.context.fulfillmentDate,
    mode: input.mode,
    payNowMinor,
    paidMinor: input.giftCardMinor + payNowMinor,
    balanceDueMinor,
    cancellationWindowHours: input.context.cancellationWindowHours,
    cancellationLabel: input.context.cancellationLabel,
  };
}

async function quoteDelivery(
  market: Market,
  body: PublicCheckoutQuoteRequest,
): Promise<{
  serviceability: PublicServiceabilityResultDto;
  deliveryFeeMinor: number;
  minimumOrderMinor: number;
  warnings: string[];
}> {
  const warnings: string[] = [];
  const hasCoordinates =
    typeof body.latitude === "number" && typeof body.longitude === "number";
  const postalCode = body.deliveryAddress?.postalCode;

  if (!postalCode) {
    return {
      serviceability: {
        serviceable: false,
        reason: "Delivery requires a serviceable postal code.",
        outlet: null,
        zone: null,
      },
      deliveryFeeMinor: 0,
      minimumOrderMinor: 0,
      warnings: ["Enter a delivery postal code to confirm serviceability."],
    };
  }

  const serviceability = await resolveServiceability(market, {
    postalCode,
    outletCode: body.outletCode,
    latitude: hasCoordinates ? body.latitude : undefined,
    longitude: hasCoordinates ? body.longitude : undefined,
  });
  const zone = serviceability.zone;

  if (!serviceability.serviceable || !zone) {
    return {
      serviceability: {
        serviceable: false,
        reason:
          serviceability.reason ??
          "Delivery is not available for this postal code from the selected outlet.",
        outlet: serviceability.outlet ?? null,
        zone: null,
      },
      deliveryFeeMinor: 0,
      minimumOrderMinor: 0,
      warnings: [
        "Delivery is not available for this postal code from the selected outlet.",
      ],
    };
  }

  return {
    serviceability,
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
  const preOrderContext = await resolvePreOrderCheckoutContext(market, body);
  const cart = await validatePublicCart(market, body.outletCode, {
    orderTiming: body.orderTiming,
    fulfillmentType: body.fulfillmentType,
    date: body.orderTiming === "pre_order" ? body.fulfillmentDate : undefined,
    slot:
      body.orderTiming === "pre_order" ? preOrderContext?.slotCode : undefined,
    preOrderMode:
      body.orderTiming === "pre_order" ? body.preOrderMode : undefined,
    items: body.items,
  });
  const warnings = cart.unavailableItems.map((item) => item.reason);
  const deliveryQuote =
    body.fulfillmentType === "delivery"
      ? await quoteDelivery(market, body)
      : null;
  const serviceability = deliveryQuote?.serviceability ?? null;
  const deliveryFeeMinor = deliveryQuote?.deliveryFeeMinor ?? 0;
  const minimumOrderMinor = deliveryQuote?.minimumOrderMinor ?? 0;
  const subtotalMinor = cart.subtotalMinor;
  const minimumOrderMet = subtotalMinor >= minimumOrderMinor;
  const maximumOrderMinor = maxOrderTotalMinorForMarket(market);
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
      maximumOrderMinor,
      donationMinor: body.donationMinor,
      couponCode: body.couponCode,
      userId: options.userId,
    }),
    getCustomerDonationOption({
      market,
      currencyCode: cart.currencyCode,
    }),
  ]);
  const giftCardApplies =
    body.orderTiming !== "pre_order" || body.preOrderMode === "advance";
  const giftCardRedemptions = await quoteGiftCardRedemption({
    market,
    currencyCode: cart.currencyCode,
    totalMinor: pricing.totals.totalMinor,
    giftCardCode: giftCardApplies ? body.giftCardCode : undefined,
    giftCardCodes: giftCardApplies ? body.giftCardCodes : undefined,
    redeemerUserId: options.userId ?? null,
  });
  const giftCardMinor = giftCardRedemptions.reduce(
    (sum, redemption) => sum + redemption.amountMinor,
    0,
  );
  const preOrder =
    body.orderTiming === "pre_order" && preOrderContext && body.preOrderMode
      ? buildPreOrderQuote({
          context: preOrderContext,
          mode: body.preOrderMode,
          lines: cart.lines,
          totalMinor: pricing.totals.totalMinor,
          giftCardMinor,
        })
      : null;
  const totals = {
    ...pricing.totals,
    giftCardMinor,
    balanceDueMinor:
      preOrder?.balanceDueMinor ??
      Math.max(0, pricing.totals.totalMinor - giftCardMinor),
  };

  warnings.push(...(deliveryQuote?.warnings ?? []));

  if (
    body.orderTiming === "pre_order" &&
    (body.giftCardCode || body.giftCardCodes?.length) &&
    !giftCardApplies
  ) {
    warnings.push(
      "Gift cards can only be applied to advance preorders for now.",
    );
  }

  if (!minimumOrderMet) {
    warnings.push("Cart subtotal is below the current minimum order.");
  }

  if (!totals.maximumOrderMet) {
    warnings.push(
      "Order total exceeds the maximum allowed per order. Reduce item quantities to continue.",
    );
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
    preOrder,
    adjustments: pricing.adjustments,
    donationOption,
    orderAdjustmentSnapshots: pricing.orderAdjustmentSnapshots,
    appliedCoupon: pricing.appliedCoupon,
    warnings,
    canPlaceOrder:
      (body.orderTiming === "pre_order"
        ? cart.availability.preorderOrderingOpen
        : cart.availability.instantOrderingOpen) &&
      cart.unavailableItems.length === 0 &&
      minimumOrderMet &&
      totals.maximumOrderMet &&
      (body.orderTiming !== "pre_order" || preOrder !== null) &&
      (body.fulfillmentType === "pickup" ||
        serviceability?.serviceable === true),
  };
}

export async function quoteCheckout(
  market: Market,
  body: PublicCheckoutQuoteRequest,
  options: { userId?: string | null } = {},
): Promise<PublicCheckoutQuoteDto> {
  const {
    orderAdjustmentSnapshots: _orderAdjustmentSnapshots,
    appliedCoupon: _appliedCoupon,
    ...quote
  } = await quoteCheckoutForOrder(market, body, options);

  return quote;
}
