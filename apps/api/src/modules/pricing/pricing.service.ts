import { prisma, type Market } from "@repo/db";
import type {
  DonationRuleMetadata,
  PublicCheckoutAdjustmentDto,
  PublicCheckoutTotalsDto,
} from "@repo/shared";
import { donationRuleMetadataSchema } from "@repo/shared";

import { ValidationError } from "@/errors/validation-error.js";

type PricingRuleRow = Awaited<ReturnType<typeof loadActivePricingRules>>[number];

type PricingTotalsInput = {
  market: Market;
  currencyCode: string;
  subtotalMinor: number;
  deliveryFeeMinor: number;
  minimumOrderMinor: number;
  minimumOrderMet: boolean;
  donationMinor?: number;
  // TODO(coupons): `couponCode` is reserved for the future offers/coupons module.
  // The current totals engine ignores it; discount totals are always 0 until a
  // coupon evaluator is added that resolves `couponCode` to a discount rule.
  couponCode?: string;
  quotedAt?: Date;
};

export type OrderAdjustmentSnapshot = PublicCheckoutAdjustmentDto & {
  pricingRuleId: string | null;
  calculationType: "percentage" | "fixed";
  currencyCode: string;
};

export type PricingTotalsResult = {
  totals: PublicCheckoutTotalsDto;
  adjustments: PublicCheckoutAdjustmentDto[];
  orderAdjustmentSnapshots: OrderAdjustmentSnapshot[];
};

function percentageAmount(baseMinor: number, rateBps: number): number {
  return Math.round((baseMinor * rateBps) / 10_000);
}

function calculateRuleAmount(rule: PricingRuleRow, baseMinor: number): number {
  if (rule.calculationType === "fixed") {
    return rule.amountMinor ?? 0;
  }

  return percentageAmount(baseMinor, rule.rateBps ?? 0);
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

  // TODO(coupons): Resolve `input.couponCode` against an offers/coupons module
  // and fold the discount into `discountMinor` + adjustments.
  const discountMinor = 0;
  const itemsAfterDiscountMinor = Math.max(0, input.subtotalMinor - discountMinor);

  const snapshots: OrderAdjustmentSnapshot[] = [];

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
    snapshots.push(snapshot({ rule, amountMinor, taxableAmountMinor: baseMinor }));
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
    snapshots.push(snapshot({ rule, amountMinor, taxableAmountMinor: baseMinor }));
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
        { path: "donationMinor", message: "Choose a configured donation amount." },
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

  return {
    totals: {
      subtotalMinor: input.subtotalMinor,
      deliveryFeeMinor: input.deliveryFeeMinor,
      taxMinor,
      feeMinor,
      discountMinor,
      donationMinor,
      totalMinor,
      minimumOrderMinor: input.minimumOrderMinor,
      minimumOrderMet: input.minimumOrderMet,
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
  };
}
