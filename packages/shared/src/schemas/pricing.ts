import { z } from "zod";

export const pricingRuleKindSchema = z.enum([
  "tax",
  "fee",
  "donation",
  "discount",
]);
export const pricingCalculationTypeSchema = z.enum(["percentage", "fixed"]);
export const pricingRuleAppliesToSchema = z.enum([
  "items_after_discount",
  "delivery_fee",
]);

/**
 * Donation rules use a fixed `amountMinor` plus an optional list of allowed
 * amounts so the customer can pick one of a few small values (e.g. 500, 1000,
 * 2000 minor units). When `allowedAmountsMinor` is empty, the only valid
 * customer selection is the rule's `amountMinor`.
 */
export const donationRuleMetadataSchema = z.object({
  allowedAmountsMinor: z.array(z.number().int().positive()).max(10).optional(),
});

export const pricingRuleMetadataSchema = z
  .object({
    donation: donationRuleMetadataSchema.optional(),
  })
  .nullable();

export const AdminPricingRuleDtoSchema = z.object({
  id: z.uuid(),
  market: z.enum(["UK", "IN"]),
  code: z.string(),
  name: z.string(),
  kind: pricingRuleKindSchema,
  calculationType: pricingCalculationTypeSchema,
  rateBps: z.number().int().nonnegative().nullable(),
  amountMinor: z.number().int().nonnegative().nullable(),
  currencyCode: z.string(),
  appliesTo: pricingRuleAppliesToSchema,
  isTaxable: z.boolean(),
  isCustomerOptional: z.boolean(),
  isActive: z.boolean(),
  effectiveFrom: z.string().datetime(),
  effectiveTo: z.string().datetime().nullable(),
  metadata: pricingRuleMetadataSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

const pricingRuleWriteShape = {
  code: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[A-Z0-9_:-]+$/),
  name: z.string().trim().min(2).max(120),
  kind: pricingRuleKindSchema,
  calculationType: pricingCalculationTypeSchema,
  rateBps: z.number().int().min(0).max(5000).nullable().optional(),
  amountMinor: z.number().int().nonnegative().nullable().optional(),
  currencyCode: z.string().trim().length(3).toUpperCase(),
  appliesTo: pricingRuleAppliesToSchema,
  isTaxable: z.boolean().optional(),
  isCustomerOptional: z.boolean().optional(),
  isActive: z.boolean().optional(),
  effectiveFrom: z.string().datetime().optional(),
  effectiveTo: z.string().datetime().nullable().optional(),
  metadata: pricingRuleMetadataSchema.optional(),
} as const;

type PricingRuleWrite = z.infer<z.ZodObject<typeof pricingRuleWriteShape>>;

export function validateMergedPricingRule(
  input: PricingRuleWrite,
  context: z.RefinementCtx,
) {
  if (input.calculationType === "percentage" && input.rateBps == null) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Percentage rules require rateBps.",
      path: ["rateBps"],
    });
  }

  if (input.calculationType === "fixed" && input.amountMinor == null) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Fixed rules require amountMinor.",
      path: ["amountMinor"],
    });
  }

  if (
    input.isCustomerOptional &&
    (input.kind !== "donation" || input.isTaxable)
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Optional customer rules must be non-taxable donations.",
      path: ["isCustomerOptional"],
    });
  }

  if (input.kind === "donation" && input.calculationType !== "fixed") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Donation rules must use fixed amounts.",
      path: ["calculationType"],
    });
  }

  const allowedAmounts = input.metadata?.donation?.allowedAmountsMinor;
  if (allowedAmounts && input.kind !== "donation") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Only donation rules can configure allowed amounts.",
      path: ["metadata", "donation", "allowedAmountsMinor"],
    });
  }
}

export const AdminCreatePricingRuleSchema = z
  .object(pricingRuleWriteShape)
  .superRefine(validateMergedPricingRule);

export const AdminUpdatePricingRuleSchema = z.object({
  ...pricingRuleWriteShape,
  code: pricingRuleWriteShape.code.optional(),
  name: pricingRuleWriteShape.name.optional(),
  kind: pricingRuleWriteShape.kind.optional(),
  calculationType: pricingRuleWriteShape.calculationType.optional(),
  currencyCode: pricingRuleWriteShape.currencyCode.optional(),
  appliesTo: pricingRuleWriteShape.appliesTo.optional(),
});

export const adminPricingRuleIdParamsSchema = z.object({ id: z.uuid() });

export type PricingRuleKind = z.infer<typeof pricingRuleKindSchema>;
export type PricingCalculationType = z.infer<
  typeof pricingCalculationTypeSchema
>;
export type PricingRuleAppliesTo = z.infer<typeof pricingRuleAppliesToSchema>;
export type PricingRuleMetadata = z.infer<typeof pricingRuleMetadataSchema>;
export type DonationRuleMetadata = z.infer<typeof donationRuleMetadataSchema>;
export type AdminPricingRuleDto = z.infer<typeof AdminPricingRuleDtoSchema>;
export type AdminCreatePricingRuleInput = z.infer<
  typeof AdminCreatePricingRuleSchema
>;
export type AdminUpdatePricingRuleInput = z.infer<
  typeof AdminUpdatePricingRuleSchema
>;
export type AdminPricingRuleIdParams = z.infer<
  typeof adminPricingRuleIdParamsSchema
>;
