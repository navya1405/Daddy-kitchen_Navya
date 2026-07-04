import { prisma, type Market, type OrderStatus, type Prisma } from "@repo/db";
import type {
  DonationRuleMetadata,
  PublicCheckoutAdjustmentDto,
  PublicCheckoutTotalsDto,
} from "@repo/shared";
import { CONFIRMED_ORDER_STATUSES, donationRuleMetadataSchema } from "@repo/shared";

import { ValidationError } from "@/errors/validation-error.js";

type PricingRuleRow = Awaited<
  ReturnType<typeof loadActivePricingRules>
>[number];

type PricingTotalsInput = {
  market: Market;
  currencyCode: string;
  outletId?: string;
  subtotalMinor: number;
  cartLines?: { brandId: string; lineTotalMinor: number }[];
  deliveryFeeMinor: number;
  minimumOrderMinor: number;
  minimumOrderMet: boolean;
  // Anti-abuse order-value ceiling. Optional: when omitted no cap is applied
  // (the checkout quote always supplies the market-specific value).
  maximumOrderMinor?: number;
  donationMinor?: number;
  couponCode?: string;
  userId?: string | null;
  quotedAt?: Date;
};

export type OrderAdjustmentSnapshot = PublicCheckoutAdjustmentDto & {
  pricingRuleId: string | null;
  calculationType: "percentage" | "fixed";
  currencyCode: string;
};

export type AppliedCouponSnapshot = {
  promoCodeId: string;
  code: string;
  name: string;
  discountMinor: number;
};

export type PricingTotalsResult = {
  totals: PublicCheckoutTotalsDto;
  adjustments: PublicCheckoutAdjustmentDto[];
  orderAdjustmentSnapshots: OrderAdjustmentSnapshot[];
  appliedCoupon: AppliedCouponSnapshot | null;
};

type PromoCodeRow = Awaited<ReturnType<typeof loadPromoCodeByCode>>;

type PromoUsageClient = Pick<Prisma.TransactionClient, "promoUsage">;

function percentageAmount(baseMinor: number, rateBps: number): number {
  return Math.round((baseMinor * rateBps) / 10_000);
}

function calculateRuleAmount(rule: PricingRuleRow, baseMinor: number): number {
  if (rule.calculationType === "fixed") {
    return rule.amountMinor ?? 0;
  }

  return percentageAmount(baseMinor, rule.rateBps ?? 0);
}

function normalizeCouponCode(code: string | undefined): string | null {
  const normalized = code?.trim();
  return normalized ? normalized : null;
}

function couponValidationIssue(message: string): ValidationError {
  return new ValidationError("Coupon code is not valid.", [
    { path: "couponCode", message },
  ]);
}

async function loadPromoCodeByCode(code: string) {
  return prisma.promoCode.findFirst({
    where: {
      code: { equals: code, mode: "insensitive" },
      deletedAt: null,
    },
  });
}

const confirmedOrderStatuses = [...CONFIRMED_ORDER_STATUSES] as OrderStatus[];

/**
 * Hard targeting for Daddy's Club codes. A club code carries an order-count
 * audience window; this rejects a redemption when the customer's confirmed-order
 * count falls outside it. Guests are rejected outright for any offer that
 * requires at least one prior order. No-op for non-club codes or club codes
 * with no window set.
 */
async function assertClubAudienceAllowed(input: {
  promoCode: NonNullable<PromoCodeRow>;
  market: Market;
  userId: string | null | undefined;
}) {
  const { promoCode } = input;
  if (!promoCode.clubVisible) return;
  if (promoCode.clubMinOrders == null && promoCode.clubMaxOrders == null) {
    return;
  }

  if (!input.userId) {
    if ((promoCode.clubMinOrders ?? 0) > 0) {
      throw couponValidationIssue("Sign in to use this offer.");
    }
    return;
  }

  const orderCount = await prisma.order.count({
    where: {
      userId: input.userId,
      market: input.market,
      status: { in: confirmedOrderStatuses },
    },
  });

  if (
    promoCode.clubMinOrders != null &&
    orderCount < promoCode.clubMinOrders
  ) {
    throw couponValidationIssue("This offer is not available on your account.");
  }
  if (
    promoCode.clubMaxOrders != null &&
    orderCount > promoCode.clubMaxOrders
  ) {
    throw couponValidationIssue("This offer is not available on your account.");
  }
}

async function assertPromoUsageAllowed(input: {
  client: PromoUsageClient;
  promoCodeId: string;
  usageLimit: number | null;
  perUserLimit: number | null;
  userId: string | null | undefined;
}) {
  if (input.usageLimit != null) {
    const usageCount = await input.client.promoUsage.count({
      where: { promoCodeId: input.promoCodeId },
    });

    if (usageCount >= input.usageLimit) {
      throw couponValidationIssue("Coupon usage limit has been reached.");
    }
  }

  if (input.perUserLimit != null) {
    if (!input.userId) {
      throw couponValidationIssue("Sign in to use this coupon.");
    }

    const userUsageCount = await input.client.promoUsage.count({
      where: { promoCodeId: input.promoCodeId, userId: input.userId },
    });

    if (userUsageCount >= input.perUserLimit) {
      throw couponValidationIssue(
        "Coupon usage limit has been reached for this account.",
      );
    }
  }
}

function eligibleSubtotalForPromo(input: {
  promoCode: NonNullable<PromoCodeRow>;
  subtotalMinor: number;
  cartLines: { brandId: string; lineTotalMinor: number }[];
}): number {
  if (!input.promoCode.brandId) return input.subtotalMinor;

  return input.cartLines
    .filter((line) => line.brandId === input.promoCode.brandId)
    .reduce((sum, line) => sum + line.lineTotalMinor, 0);
}

function calculateCouponDiscount(input: {
  promoCode: NonNullable<PromoCodeRow>;
  eligibleSubtotalMinor: number;
  deliveryFeeMinor: number;
}): number {
  const { promoCode, eligibleSubtotalMinor, deliveryFeeMinor } = input;

  if (promoCode.discountType === "fixed_amount") {
    return Math.min(eligibleSubtotalMinor, promoCode.amountMinor ?? 0);
  }

  if (promoCode.discountType === "percentage") {
    const uncapped = percentageAmount(
      eligibleSubtotalMinor,
      promoCode.percentageBasisPoints ?? 0,
    );
    return Math.min(uncapped, promoCode.maxDiscountMinor ?? uncapped);
  }

  return deliveryFeeMinor;
}

async function evaluateCoupon(input: {
  market: Market;
  subtotalMinor: number;
  deliveryFeeMinor: number;
  outletId: string;
  cartLines: { brandId: string; lineTotalMinor: number }[];
  couponCode?: string;
  userId?: string | null;
  at: Date;
}): Promise<{
  promoCode: NonNullable<PromoCodeRow>;
  discountMinor: number;
  taxableAmountMinor: number | null;
} | null> {
  const code = normalizeCouponCode(input.couponCode);
  if (!code) return null;

  const promoCode = await loadPromoCodeByCode(code);

  if (!promoCode) throw couponValidationIssue("Coupon code was not found.");
  if (!promoCode.isActive)
    throw couponValidationIssue("Coupon code is inactive.");
  if (promoCode.validFrom > input.at)
    throw couponValidationIssue("Coupon code is not active yet.");
  if (promoCode.validTo && promoCode.validTo <= input.at) {
    throw couponValidationIssue("Coupon code has expired.");
  }
  if (promoCode.market && promoCode.market !== input.market) {
    throw couponValidationIssue("Coupon code is not available in this market.");
  }
  if (promoCode.outletId && promoCode.outletId !== input.outletId) {
    throw couponValidationIssue(
      "Coupon code is not available for this outlet.",
    );
  }
  if (
    promoCode.minimumOrderMinor != null &&
    input.subtotalMinor < promoCode.minimumOrderMinor
  ) {
    throw couponValidationIssue(
      "Cart subtotal is below the coupon minimum order.",
    );
  }

  await assertClubAudienceAllowed({
    promoCode,
    market: input.market,
    userId: input.userId,
  });

  const eligibleSubtotalMinor = eligibleSubtotalForPromo({
    promoCode,
    subtotalMinor: input.subtotalMinor,
    cartLines: input.cartLines,
  });

  if (promoCode.brandId && eligibleSubtotalMinor <= 0) {
    throw couponValidationIssue(
      "Coupon code is not valid for the selected items.",
    );
  }

  await assertPromoUsageAllowed({
    client: prisma,
    promoCodeId: promoCode.id,
    usageLimit: promoCode.usageLimit,
    perUserLimit: promoCode.perUserLimit,
    userId: input.userId,
  });

  const discountMinor = calculateCouponDiscount({
    promoCode,
    eligibleSubtotalMinor,
    deliveryFeeMinor: input.deliveryFeeMinor,
  });

  return {
    promoCode,
    discountMinor: Math.max(0, Math.min(input.subtotalMinor, discountMinor)),
    taxableAmountMinor:
      promoCode.discountType === "free_delivery"
        ? input.deliveryFeeMinor
        : eligibleSubtotalMinor,
  };
}

export async function assertCouponUsageAvailableForOrder(input: {
  tx: PromoUsageClient;
  promoCodeId: string;
  userId?: string | null;
}) {
  const promoCode = await prisma.promoCode.findFirst({
    where: { id: input.promoCodeId, deletedAt: null },
  });

  if (!promoCode) throw couponValidationIssue("Coupon code was not found.");

  await assertPromoUsageAllowed({
    client: input.tx,
    promoCodeId: promoCode.id,
    usageLimit: promoCode.usageLimit,
    perUserLimit: promoCode.perUserLimit,
    userId: input.userId,
  });
}

function snapshot(input: {
  rule: PricingRuleRow;
  amountMinor: number;
  taxableAmountMinor: number | null;
}): OrderAdjustmentSnapshot {
  return {
    pricingRuleId: input.rule.id,
    kind: input.rule.kind,
    code: input.rule.code,
    name: input.rule.name,
    calculationType: input.rule.calculationType,
    rateBps: input.rule.rateBps,
    amountMinor: input.amountMinor,
    taxableAmountMinor: input.taxableAmountMinor,
    currencyCode: input.rule.currencyCode,
  };
}

async function loadActivePricingRules(
  market: Market,
  currencyCode: string,
  at: Date,
) {
  return prisma.pricingRule.findMany({
    where: {
      market,
      currencyCode,
      isActive: true,
      effectiveFrom: { lte: at },
      OR: [{ effectiveTo: null }, { effectiveTo: { gt: at } }],
    },
    orderBy: [{ kind: "asc" }, { createdAt: "asc" }],
  });
}

function readDonationMetadata(rule: PricingRuleRow): DonationRuleMetadata {
  const parsed = donationRuleMetadataSchema.safeParse(
    (rule.metadata as { donation?: unknown } | null)?.donation ?? {},
  );
  return parsed.success ? parsed.data : {};
}

/**
 * Returns the list of donation amount choices a customer can pick for a market.
 * Empty when no active customer-optional donation rule is configured.
 */
export async function listAvailableDonationAmounts(input: {
  market: Market;
  currencyCode: string;
  at?: Date;
}): Promise<number[]> {
  const rules = await loadActivePricingRules(
    input.market,
    input.currencyCode,
    input.at ?? new Date(),
  );
  const donationRule = rules.find(
    (rule) =>
      rule.kind === "donation" &&
      rule.isCustomerOptional &&
      rule.calculationType === "fixed",
  );

  if (!donationRule) return [];

  const metadata = readDonationMetadata(donationRule);
  return metadata.allowedAmountsMinor && metadata.allowedAmountsMinor.length > 0
    ? metadata.allowedAmountsMinor
    : [donationRule.amountMinor ?? 0].filter((value) => value > 0);
}

export type CustomerDonationOption = {
  code: string;
  name: string;
  currencyCode: string;
  defaultAmountMinor: number;
  allowedAmountsMinor: number[];
};

/**
 * Returns the active customer-optional donation rule for a market so the
 * frontend can render a "round up / donate" picker. Returns null when no such
 * rule is configured.
 */
export async function getCustomerDonationOption(input: {
  market: Market;
  currencyCode: string;
  at?: Date;
}): Promise<CustomerDonationOption | null> {
  const rules = await loadActivePricingRules(
    input.market,
    input.currencyCode,
    input.at ?? new Date(),
  );
  const donationRule = rules.find(
    (rule) =>
      rule.kind === "donation" &&
      rule.isCustomerOptional &&
      rule.calculationType === "fixed",
  );

  if (!donationRule) return null;

  const metadata = readDonationMetadata(donationRule);
  const allowed =
    metadata.allowedAmountsMinor && metadata.allowedAmountsMinor.length > 0
      ? metadata.allowedAmountsMinor
      : [donationRule.amountMinor ?? 0].filter((value) => value > 0);

  if (allowed.length === 0) return null;

  return {
    code: donationRule.code,
    name: donationRule.name,
    currencyCode: donationRule.currencyCode,
    defaultAmountMinor: donationRule.amountMinor ?? allowed[0] ?? 0,
    allowedAmountsMinor: allowed,
  };
}

export async function calculatePricingTotals(
  input: PricingTotalsInput,
): Promise<PricingTotalsResult> {
  const quotedAt = input.quotedAt ?? new Date();
  const rules = await loadActivePricingRules(
    input.market,
    input.currencyCode,
    quotedAt,
  );

  const coupon = await evaluateCoupon({
    market: input.market,
    subtotalMinor: input.subtotalMinor,
    deliveryFeeMinor: input.deliveryFeeMinor,
    outletId: input.outletId ?? "",
    cartLines: input.cartLines ?? [],
    couponCode: input.couponCode,
    userId: input.userId,
    at: quotedAt,
  });
  const discountMinor = coupon?.discountMinor ?? 0;
  const itemsAfterDiscountMinor = Math.max(
    0,
    input.subtotalMinor - discountMinor,
  );

  const snapshots: OrderAdjustmentSnapshot[] = [];

  if (coupon && discountMinor > 0) {
    snapshots.push({
      pricingRuleId: null,
      kind: "discount",
      code: coupon.promoCode.code,
      name: coupon.promoCode.name,
      calculationType:
        coupon.promoCode.discountType === "percentage" ? "percentage" : "fixed",
      rateBps: coupon.promoCode.percentageBasisPoints,
      amountMinor: discountMinor,
      taxableAmountMinor: coupon.taxableAmountMinor,
      currencyCode: input.currencyCode,
    });
  }

  // 1. Fees first so taxes can include taxable fee amounts in their base.
  let feeMinor = 0;
  let taxableFeeMinor = 0;
  for (const rule of rules.filter((candidate) => candidate.kind === "fee")) {
    const baseMinor =
      rule.appliesTo === "delivery_fee"
        ? input.deliveryFeeMinor
        : itemsAfterDiscountMinor;
    const amountMinor = calculateRuleAmount(rule, baseMinor);
    if (amountMinor <= 0) continue;

    feeMinor += amountMinor;
    if (rule.isTaxable) taxableFeeMinor += amountMinor;
    snapshots.push(
      snapshot({ rule, amountMinor, taxableAmountMinor: baseMinor }),
    );
  }

  // 2. Taxes. `items_after_discount` includes taxable fees so admin can flag a
  // platform fee as taxable. Delivery-fee taxation is opted in by creating a
  // separate tax rule with `appliesTo = delivery_fee`.
  let taxMinor = 0;
  for (const rule of rules.filter((candidate) => candidate.kind === "tax")) {
    const baseMinor =
      rule.appliesTo === "delivery_fee"
        ? input.deliveryFeeMinor
        : itemsAfterDiscountMinor + taxableFeeMinor;
    const amountMinor = calculateRuleAmount(rule, baseMinor);
    if (amountMinor <= 0) continue;

    taxMinor += amountMinor;
    snapshots.push(
      snapshot({ rule, amountMinor, taxableAmountMinor: baseMinor }),
    );
  }

  // 3. Customer-selected donation. Validated against configured allowed
  // amounts so a customer cannot send an arbitrary value.
  const donationMinor = input.donationMinor ?? 0;
  if (donationMinor > 0) {
    const donationRule = rules.find(
      (rule) =>
        rule.kind === "donation" &&
        rule.isCustomerOptional &&
        rule.calculationType === "fixed",
    );

    if (!donationRule) {
      throw new ValidationError("Donations are not enabled.", [
        { path: "donationMinor", message: "No active donation rule." },
      ]);
    }

    const metadata = readDonationMetadata(donationRule);
    const allowed =
      metadata.allowedAmountsMinor && metadata.allowedAmountsMinor.length > 0
        ? metadata.allowedAmountsMinor
        : [donationRule.amountMinor ?? 0];

    if (!allowed.includes(donationMinor)) {
      throw new ValidationError("Selected donation amount is not available.", [
        {
          path: "donationMinor",
          message: "Choose a configured donation amount.",
        },
      ]);
    }

    snapshots.push(
      snapshot({
        rule: donationRule,
        amountMinor: donationMinor,
        taxableAmountMinor: null,
      }),
    );
  }

  const totalMinor = Math.max(
    0,
    input.subtotalMinor +
      input.deliveryFeeMinor +
      taxMinor +
      feeMinor -
      discountMinor +
      donationMinor,
  );

  const maximumOrderMinor = input.maximumOrderMinor ?? Number.MAX_SAFE_INTEGER;
  const maximumOrderMet = totalMinor <= maximumOrderMinor;

  return {
    totals: {
      subtotalMinor: input.subtotalMinor,
      deliveryFeeMinor: input.deliveryFeeMinor,
      taxMinor,
      feeMinor,
      discountMinor,
      giftCardMinor: 0,
      donationMinor,
      totalMinor,
      balanceDueMinor: totalMinor,
      minimumOrderMinor: input.minimumOrderMinor,
      minimumOrderMet: input.minimumOrderMet,
      maximumOrderMinor,
      maximumOrderMet,
    },
    adjustments: snapshots.map(
      ({
        pricingRuleId: _pricingRuleId,
        calculationType: _calculationType,
        currencyCode: _currencyCode,
        ...line
      }) => line,
    ),
    orderAdjustmentSnapshots: snapshots,
    appliedCoupon:
      coupon && discountMinor > 0
        ? {
            promoCodeId: coupon.promoCode.id,
            code: coupon.promoCode.code,
            name: coupon.promoCode.name,
            discountMinor,
          }
        : null,
  };
}
