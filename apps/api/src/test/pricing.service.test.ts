import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  pricingRuleFindMany: vi.fn(),
  promoCodeFindFirst: vi.fn(),
  promoUsageCount: vi.fn(),
  orderCount: vi.fn(),
}));

vi.mock("@repo/db", () => ({
  prisma: {
    pricingRule: {
      findMany: dbMocks.pricingRuleFindMany,
    },
    promoCode: {
      findFirst: dbMocks.promoCodeFindFirst,
    },
    promoUsage: {
      count: dbMocks.promoUsageCount,
    },
    order: {
      count: dbMocks.orderCount,
    },
  },
}));

type Rule = {
  id: string;
  market: "UK" | "IN";
  code: string;
  name: string;
  kind: "tax" | "fee" | "donation" | "discount";
  calculationType: "percentage" | "fixed";
  rateBps: number | null;
  amountMinor: number | null;
  currencyCode: string;
  appliesTo: "items_after_discount" | "delivery_fee";
  isTaxable: boolean;
  isCustomerOptional: boolean;
  isActive: boolean;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  metadata: unknown | null;
  createdAt: Date;
  updatedAt: Date;
};

type PromoCode = {
  id: string;
  code: string;
  type: "promo" | "corporate";
  name: string;
  description: string | null;
  organizationName: string | null;
  discountType: "fixed_amount" | "percentage" | "free_delivery";
  amountMinor: number | null;
  percentageBasisPoints: number | null;
  maxDiscountMinor: number | null;
  minimumOrderMinor: number | null;
  usageLimit: number | null;
  perUserLimit: number | null;
  market: "UK" | "IN" | null;
  outletId: string | null;
  brandId: string | null;
  validFrom: Date;
  validTo: Date | null;
  isActive: boolean;
  metadata: unknown | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  deletedBy: string | null;
  clubVisible: boolean;
  clubTag: string | null;
  clubMinOrders: number | null;
  clubMaxOrders: number | null;
};

function buildRule(overrides: Partial<Rule>): Rule {
  return {
    id: overrides.id ?? "00000000-0000-4000-8000-000000000001",
    market: "IN",
    code: "RULE",
    name: "Rule",
    kind: "tax",
    calculationType: "percentage",
    rateBps: 250,
    amountMinor: null,
    currencyCode: "INR",
    appliesTo: "items_after_discount",
    isTaxable: false,
    isCustomerOptional: false,
    isActive: true,
    effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
    effectiveTo: null,
    metadata: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

function buildPromoCode(overrides: Partial<PromoCode> = {}): PromoCode {
  return {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    code: "SAVE10",
    type: "promo",
    name: "Save 10%",
    description: null,
    organizationName: null,
    discountType: "percentage",
    amountMinor: null,
    percentageBasisPoints: 1_000,
    maxDiscountMinor: null,
    minimumOrderMinor: null,
    usageLimit: null,
    perUserLimit: null,
    market: "IN",
    outletId: null,
    brandId: null,
    validFrom: new Date("2026-01-01T00:00:00.000Z"),
    validTo: null,
    isActive: true,
    metadata: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    deletedAt: null,
    deletedBy: null,
    clubVisible: false,
    clubTag: null,
    clubMinOrders: null,
    clubMaxOrders: null,
    ...overrides,
  };
}

async function importService() {
  vi.resetModules();
  return import("@/modules/pricing/pricing.service.js");
}

describe("calculatePricingTotals", () => {
  beforeEach(() => {
    dbMocks.pricingRuleFindMany.mockReset();
    dbMocks.promoCodeFindFirst.mockReset();
    dbMocks.promoUsageCount.mockReset();
    dbMocks.orderCount.mockReset();
    dbMocks.promoCodeFindFirst.mockResolvedValue(null);
    dbMocks.promoUsageCount.mockResolvedValue(0);
    dbMocks.orderCount.mockResolvedValue(0);
  });

  it("returns zero tax when no rules are configured", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
    const { calculatePricingTotals } = await importService();

    const result = await calculatePricingTotals({
      market: "IN",
      currencyCode: "INR",
      subtotalMinor: 50_000,
      deliveryFeeMinor: 3_000,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
    });

    expect(result.totals.taxMinor).toBe(0);
    expect(result.totals.feeMinor).toBe(0);
    expect(result.totals.totalMinor).toBe(53_000);
    expect(result.adjustments).toEqual([]);
  });

  it("itemizes CGST and SGST applied to items after discount", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      buildRule({ code: "CGST", name: "CGST 2.5%" }),
      buildRule({
        id: "00000000-0000-4000-8000-000000000002",
        code: "SGST",
        name: "SGST 2.5%",
      }),
    ]);

    const { calculatePricingTotals } = await importService();
    const result = await calculatePricingTotals({
      market: "IN",
      currencyCode: "INR",
      subtotalMinor: 50_000,
      deliveryFeeMinor: 3_000,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
    });

    expect(result.totals.taxMinor).toBe(2_500);
    expect(result.totals.totalMinor).toBe(55_500);
    expect(result.adjustments.map((line) => line.code)).toEqual([
      "CGST",
      "SGST",
    ]);
    expect(result.adjustments[0]?.taxableAmountMinor).toBe(50_000);
  });

  it("excludes delivery fee from item-level tax base by default", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      buildRule({ code: "VAT", name: "VAT 20%", rateBps: 2_000 }),
    ]);

    const { calculatePricingTotals } = await importService();
    const result = await calculatePricingTotals({
      market: "UK",
      currencyCode: "GBP",
      subtotalMinor: 10_000,
      deliveryFeeMinor: 500,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
    });

    expect(result.totals.taxMinor).toBe(2_000);
    expect(result.adjustments[0]?.taxableAmountMinor).toBe(10_000);
  });

  it("includes taxable fees in the item-level tax base", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      buildRule({
        id: "00000000-0000-4000-8000-000000000010",
        code: "PLATFORM_FEE",
        name: "Platform fee",
        kind: "fee",
        calculationType: "fixed",
        rateBps: null,
        amountMinor: 1_000,
        isTaxable: true,
      }),
      buildRule({
        id: "00000000-0000-4000-8000-000000000011",
        code: "VAT",
        name: "VAT 20%",
        rateBps: 2_000,
      }),
    ]);

    const { calculatePricingTotals } = await importService();
    const result = await calculatePricingTotals({
      market: "UK",
      currencyCode: "GBP",
      subtotalMinor: 10_000,
      deliveryFeeMinor: 0,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
    });

    expect(result.totals.feeMinor).toBe(1_000);
    // 20% of (10_000 + 1_000 taxable fee) = 2_200
    expect(result.totals.taxMinor).toBe(2_200);
  });

  it("applies a tax rule scoped to delivery_fee", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      buildRule({
        code: "DELIVERY_VAT",
        name: "VAT on delivery 20%",
        appliesTo: "delivery_fee",
        rateBps: 2_000,
      }),
    ]);

    const { calculatePricingTotals } = await importService();
    const result = await calculatePricingTotals({
      market: "UK",
      currencyCode: "GBP",
      subtotalMinor: 10_000,
      deliveryFeeMinor: 500,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
    });

    expect(result.totals.taxMinor).toBe(100);
    expect(result.adjustments[0]?.taxableAmountMinor).toBe(500);
  });

  it("adds donation but keeps it out of the tax base", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      buildRule({ code: "CGST", rateBps: 250 }),
      buildRule({
        id: "00000000-0000-4000-8000-000000000099",
        code: "FOOD_BANK",
        name: "Food bank donation",
        kind: "donation",
        calculationType: "fixed",
        rateBps: null,
        amountMinor: 500,
        isCustomerOptional: true,
        metadata: { donation: { allowedAmountsMinor: [500, 1000, 2000] } },
      }),
    ]);

    const { calculatePricingTotals } = await importService();
    const result = await calculatePricingTotals({
      market: "IN",
      currencyCode: "INR",
      subtotalMinor: 50_000,
      deliveryFeeMinor: 0,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
      donationMinor: 1_000,
    });

    expect(result.totals.taxMinor).toBe(1_250);
    expect(result.totals.donationMinor).toBe(1_000);
    expect(result.totals.totalMinor).toBe(52_250);
    expect(
      result.adjustments.find((line) => line.kind === "donation"),
    ).toMatchObject({
      code: "FOOD_BANK",
      amountMinor: 1_000,
    });
  });

  it("rejects donation amount not in the allowed list", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      buildRule({
        code: "FOOD_BANK",
        kind: "donation",
        calculationType: "fixed",
        rateBps: null,
        amountMinor: 500,
        isCustomerOptional: true,
        metadata: { donation: { allowedAmountsMinor: [500, 1000] } },
      }),
    ]);

    const { calculatePricingTotals } = await importService();

    await expect(
      calculatePricingTotals({
        market: "IN",
        currencyCode: "INR",
        subtotalMinor: 10_000,
        deliveryFeeMinor: 0,
        minimumOrderMinor: 0,
        minimumOrderMet: true,
        donationMinor: 999,
      }),
    ).rejects.toThrow(/donation amount/i);
  });

  it("rejects donation when no donation rule is configured", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
    const { calculatePricingTotals } = await importService();

    await expect(
      calculatePricingTotals({
        market: "IN",
        currencyCode: "INR",
        subtotalMinor: 10_000,
        deliveryFeeMinor: 0,
        minimumOrderMinor: 0,
        minimumOrderMet: true,
        donationMinor: 500,
      }),
    ).rejects.toThrow(/donations are not enabled/i);
  });

  it("applies a percentage coupon before tax", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      buildRule({ code: "GST", name: "GST 5%", rateBps: 500 }),
    ]);
    dbMocks.promoCodeFindFirst.mockResolvedValue(
      buildPromoCode({ percentageBasisPoints: 1_000 }),
    );
    const { calculatePricingTotals } = await importService();

    const result = await calculatePricingTotals({
      market: "IN",
      currencyCode: "INR",
      outletId: "33333333-3333-4333-8333-333333333333",
      subtotalMinor: 10_000,
      cartLines: [{ brandId: "brand-1", lineTotalMinor: 10_000 }],
      deliveryFeeMinor: 500,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
      couponCode: "SAVE10",
    });

    expect(result.totals.discountMinor).toBe(1_000);
    expect(result.totals.taxMinor).toBe(450);
    expect(result.totals.totalMinor).toBe(9_950);
    expect(result.appliedCoupon).toMatchObject({
      promoCodeId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      discountMinor: 1_000,
    });
    expect(result.adjustments[0]).toMatchObject({
      kind: "discount",
      code: "SAVE10",
      amountMinor: 1_000,
      rateBps: 1_000,
    });
  });

  it("caps fixed amount coupons to the eligible brand subtotal", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
    dbMocks.promoCodeFindFirst.mockResolvedValue(
      buildPromoCode({
        code: "BRAND500",
        name: "Brand 500 off",
        discountType: "fixed_amount",
        amountMinor: 500,
        percentageBasisPoints: null,
        brandId: "brand-eligible",
      }),
    );
    const { calculatePricingTotals } = await importService();

    const result = await calculatePricingTotals({
      market: "IN",
      currencyCode: "INR",
      outletId: "33333333-3333-4333-8333-333333333333",
      subtotalMinor: 800,
      cartLines: [
        { brandId: "brand-eligible", lineTotalMinor: 300 },
        { brandId: "brand-other", lineTotalMinor: 500 },
      ],
      deliveryFeeMinor: 0,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
      couponCode: "BRAND500",
    });

    expect(result.totals.discountMinor).toBe(300);
    expect(result.totals.totalMinor).toBe(500);
  });

  it("applies free delivery coupons to the delivery fee", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
    dbMocks.promoCodeFindFirst.mockResolvedValue(
      buildPromoCode({
        code: "FREEDEL",
        name: "Free delivery",
        discountType: "free_delivery",
        percentageBasisPoints: null,
      }),
    );
    const { calculatePricingTotals } = await importService();

    const result = await calculatePricingTotals({
      market: "IN",
      currencyCode: "INR",
      outletId: "33333333-3333-4333-8333-333333333333",
      subtotalMinor: 1_000,
      deliveryFeeMinor: 250,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
      couponCode: "FREEDEL",
    });

    expect(result.totals.discountMinor).toBe(250);
    expect(result.totals.totalMinor).toBe(1_000);
  });

  it("rejects coupons that reached the usage limit", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
    dbMocks.promoCodeFindFirst.mockResolvedValue(
      buildPromoCode({ usageLimit: 2 }),
    );
    dbMocks.promoUsageCount.mockResolvedValue(2);
    const { calculatePricingTotals } = await importService();

    await expect(
      calculatePricingTotals({
        market: "IN",
        currencyCode: "INR",
        outletId: "33333333-3333-4333-8333-333333333333",
        subtotalMinor: 1_000,
        deliveryFeeMinor: 0,
        minimumOrderMinor: 0,
        minimumOrderMet: true,
        couponCode: "SAVE10",
      }),
    ).rejects.toThrow(/coupon code is not valid/i);
  });
});

describe("Daddy's Club hard targeting", () => {
  beforeEach(() => {
    dbMocks.pricingRuleFindMany.mockReset();
    dbMocks.promoCodeFindFirst.mockReset();
    dbMocks.promoUsageCount.mockReset();
    dbMocks.orderCount.mockReset();
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
    dbMocks.promoUsageCount.mockResolvedValue(0);
    dbMocks.orderCount.mockResolvedValue(0);
  });

  const userId = "11111111-1111-1111-1111-111111111111";
  const outletId = "33333333-3333-4333-8333-333333333333";

  function clubOffer(overrides: Partial<PromoCode> = {}): PromoCode {
    return buildPromoCode({
      code: "CLUB5",
      name: "Members 5+",
      discountType: "percentage",
      percentageBasisPoints: 1_000,
      clubVisible: true,
      clubMinOrders: 5,
      clubMaxOrders: null,
      ...overrides,
    });
  }

  it("rejects a club code when the customer is below the audience window", async () => {
    dbMocks.promoCodeFindFirst.mockResolvedValue(clubOffer());
    dbMocks.orderCount.mockResolvedValue(2);
    const { calculatePricingTotals } = await importService();

    await expect(
      calculatePricingTotals({
        market: "IN",
        currencyCode: "INR",
        outletId,
        subtotalMinor: 10_000,
        deliveryFeeMinor: 0,
        minimumOrderMinor: 0,
        minimumOrderMet: true,
        couponCode: "CLUB5",
        userId,
      }),
    ).rejects.toThrow(/coupon code is not valid/i);
    expect(dbMocks.orderCount).toHaveBeenCalledWith({
      where: {
        userId,
        market: "IN",
        status: { in: expect.arrayContaining(["confirmed", "completed"]) },
      },
    });
  });

  it("rejects a club code when the customer is above the audience window", async () => {
    dbMocks.promoCodeFindFirst.mockResolvedValue(
      clubOffer({ clubMinOrders: 1, clubMaxOrders: 4 }),
    );
    dbMocks.orderCount.mockResolvedValue(9);
    const { calculatePricingTotals } = await importService();

    await expect(
      calculatePricingTotals({
        market: "IN",
        currencyCode: "INR",
        outletId,
        subtotalMinor: 10_000,
        deliveryFeeMinor: 0,
        minimumOrderMinor: 0,
        minimumOrderMet: true,
        couponCode: "CLUB5",
        userId,
      }),
    ).rejects.toThrow(/coupon code is not valid/i);
  });

  it("accepts a club code when the customer is inside the audience window", async () => {
    dbMocks.promoCodeFindFirst.mockResolvedValue(clubOffer());
    dbMocks.orderCount.mockResolvedValue(7);
    const { calculatePricingTotals } = await importService();

    const result = await calculatePricingTotals({
      market: "IN",
      currencyCode: "INR",
      outletId,
      subtotalMinor: 10_000,
      cartLines: [{ brandId: "b1", lineTotalMinor: 10_000 }],
      deliveryFeeMinor: 0,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
      couponCode: "CLUB5",
      userId,
    });

    expect(result.totals.discountMinor).toBe(1_000);
    expect(result.appliedCoupon).toMatchObject({ discountMinor: 1_000 });
  });

  it("rejects a guest for a club code that requires prior orders", async () => {
    dbMocks.promoCodeFindFirst.mockResolvedValue(clubOffer());
    const { calculatePricingTotals } = await importService();

    await expect(
      calculatePricingTotals({
        market: "IN",
        currencyCode: "INR",
        outletId,
        subtotalMinor: 10_000,
        deliveryFeeMinor: 0,
        minimumOrderMinor: 0,
        minimumOrderMet: true,
        couponCode: "CLUB5",
        userId: null,
      }),
    ).rejects.toThrow(/coupon code is not valid/i);
    // Guests are rejected without ever counting orders.
    expect(dbMocks.orderCount).not.toHaveBeenCalled();
  });

  it("allows a guest for a newcomer club code and skips the order count", async () => {
    dbMocks.promoCodeFindFirst.mockResolvedValue(
      clubOffer({ code: "WELCOME", clubMinOrders: 0, clubMaxOrders: 0 }),
    );
    const { calculatePricingTotals } = await importService();

    const result = await calculatePricingTotals({
      market: "IN",
      currencyCode: "INR",
      outletId,
      subtotalMinor: 10_000,
      cartLines: [{ brandId: "b1", lineTotalMinor: 10_000 }],
      deliveryFeeMinor: 0,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
      couponCode: "WELCOME",
      userId: null,
    });

    expect(result.totals.discountMinor).toBe(1_000);
    expect(dbMocks.orderCount).not.toHaveBeenCalled();
  });

  it("does not count orders for a non-club coupon", async () => {
    dbMocks.promoCodeFindFirst.mockResolvedValue(
      buildPromoCode({ percentageBasisPoints: 1_000 }),
    );
    const { calculatePricingTotals } = await importService();

    await calculatePricingTotals({
      market: "IN",
      currencyCode: "INR",
      outletId,
      subtotalMinor: 10_000,
      cartLines: [{ brandId: "b1", lineTotalMinor: 10_000 }],
      deliveryFeeMinor: 0,
      minimumOrderMinor: 0,
      minimumOrderMet: true,
      couponCode: "SAVE10",
      userId,
    });

    expect(dbMocks.orderCount).not.toHaveBeenCalled();
  });
});

describe("listAvailableDonationAmounts", () => {
  beforeEach(() => {
    dbMocks.pricingRuleFindMany.mockReset();
  });

  it("returns the configured allowed amounts", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      buildRule({
        kind: "donation",
        calculationType: "fixed",
        rateBps: null,
        amountMinor: 500,
        isCustomerOptional: true,
        metadata: { donation: { allowedAmountsMinor: [500, 1000, 2000] } },
      }),
    ]);

    const { listAvailableDonationAmounts } = await importService();
    const amounts = await listAvailableDonationAmounts({
      market: "IN",
      currencyCode: "INR",
    });

    expect(amounts).toEqual([500, 1000, 2000]);
  });

  it("falls back to the rule amount when no allowed list is set", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([
      buildRule({
        kind: "donation",
        calculationType: "fixed",
        rateBps: null,
        amountMinor: 750,
        isCustomerOptional: true,
        metadata: null,
      }),
    ]);

    const { listAvailableDonationAmounts } = await importService();
    const amounts = await listAvailableDonationAmounts({
      market: "IN",
      currencyCode: "INR",
    });

    expect(amounts).toEqual([750]);
  });

  it("returns an empty list when no customer-optional donation rule exists", async () => {
    dbMocks.pricingRuleFindMany.mockResolvedValue([]);
    const { listAvailableDonationAmounts } = await importService();
    const amounts = await listAvailableDonationAmounts({
      market: "IN",
      currencyCode: "INR",
    });

    expect(amounts).toEqual([]);
  });
});
