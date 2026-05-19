import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  pricingRuleFindMany: vi.fn(),
}));

vi.mock("@repo/db", () => ({
  prisma: {
    pricingRule: {
      findMany: dbMocks.pricingRuleFindMany,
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

async function importService() {
  vi.resetModules();
  return import("@/modules/pricing/pricing.service.js");
}

describe("calculatePricingTotals", () => {
  beforeEach(() => {
    dbMocks.pricingRuleFindMany.mockReset();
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
    expect(result.adjustments.find((line) => line.kind === "donation")).toMatchObject({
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
