import { z } from "zod";

const marketSchema = z.enum(["UK", "IN"]);
const paymentProviderSchema = z.enum(["stripe", "razorpay"]);

/**
 * Order statuses that count toward a customer's "confirmed order" history for
 * Daddy's Club audience targeting. Excludes `placed` (not yet confirmed),
 * `cancelled`, and `refunded`. Defined once and reused for both `/club`
 * visibility and hard targeting at checkout.
 */
export const CONFIRMED_ORDER_STATUSES = [
  "confirmed",
  "amended",
  "preparing",
  "ready",
  "dispatched",
  "delivered",
  "collected",
  "completed",
] as const;

export const promoCodeTypeSchema = z.enum(["promo", "corporate"]);
export const promoDiscountTypeSchema = z.enum([
  "fixed_amount",
  "percentage",
  "free_delivery",
]);
export const giftCardStatusSchema = z.enum([
  "active",
  "exhausted",
  "expired",
  "cancelled",
]);
export const giftCardLedgerEntryTypeSchema = z.enum([
  "purchase",
  "redemption",
  "refund",
  "adjustment",
  "complimentary",
]);

const promoCodeSchema = z
  .string()
  .trim()
  .min(2)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/, {
    message: "Code must use letters, numbers, underscores, or hyphens only.",
  })
  .transform((value) => value.toUpperCase());

const nullableTrimmed = (max: number) =>
  z.union([z.string().trim().min(1).max(max), z.null()]).optional();

const nullableMoney = z.number().int().nonnegative().nullable().optional();

const promoCodeWriteShape = {
  code: promoCodeSchema,
  type: promoCodeTypeSchema,
  name: z.string().trim().min(2).max(120),
  description: nullableTrimmed(500),
  organizationName: nullableTrimmed(160),
  discountType: promoDiscountTypeSchema,
  amountMinor: nullableMoney,
  percentageBasisPoints: z
    .number()
    .int()
    .min(1)
    .max(10_000)
    .nullable()
    .optional(),
  maxDiscountMinor: nullableMoney,
  minimumOrderMinor: nullableMoney,
  usageLimit: z.number().int().positive().nullable().optional(),
  perUserLimit: z.number().int().positive().nullable().optional(),
  brandId: z.uuid().nullable().optional(),
  validFrom: z.string().datetime().optional(),
  validTo: z.string().datetime().nullable().optional(),
  isActive: z.boolean().optional(),
  // Daddy's Club
  clubVisible: z.boolean().optional(),
  clubTag: nullableTrimmed(80),
  clubMinOrders: z.number().int().nonnegative().nullable().optional(),
  clubMaxOrders: z.number().int().nonnegative().nullable().optional(),
} as const;

type PromoCodeWrite = z.infer<z.ZodObject<typeof promoCodeWriteShape>>;

export function validatePromoCodeWrite(
  input: PromoCodeWrite,
  context: z.RefinementCtx,
) {
  if (input.discountType === "fixed_amount" && !input.amountMinor) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Fixed amount promo codes require amountMinor.",
      path: ["amountMinor"],
    });
  }

  if (input.discountType === "percentage" && !input.percentageBasisPoints) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Percentage promo codes require percentageBasisPoints.",
      path: ["percentageBasisPoints"],
    });
  }

  if (
    input.clubMinOrders != null &&
    input.clubMaxOrders != null &&
    input.clubMaxOrders < input.clubMinOrders
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "clubMaxOrders must be greater than or equal to clubMinOrders.",
      path: ["clubMaxOrders"],
    });
  }

  if (input.validFrom && input.validTo) {
    const validFrom = Date.parse(input.validFrom);
    const validTo = Date.parse(input.validTo);

    if (
      Number.isFinite(validFrom) &&
      Number.isFinite(validTo) &&
      validTo <= validFrom
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "validTo must be after validFrom.",
        path: ["validTo"],
      });
    }
  }
}

export const AdminPromoCodeStatsDtoSchema = z.object({
  redemptionCount: z.number().int().nonnegative(),
  totalDiscountMinor: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
});

export const AdminPromoCodeDtoSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  type: promoCodeTypeSchema,
  name: z.string(),
  description: z.string().nullable(),
  organizationName: z.string().nullable(),
  discountType: promoDiscountTypeSchema,
  amountMinor: z.number().int().nonnegative().nullable(),
  percentageBasisPoints: z.number().int().nonnegative().nullable(),
  maxDiscountMinor: z.number().int().nonnegative().nullable(),
  minimumOrderMinor: z.number().int().nonnegative().nullable(),
  usageLimit: z.number().int().positive().nullable(),
  perUserLimit: z.number().int().positive().nullable(),
  market: marketSchema.nullable(),
  outletId: z.uuid().nullable(),
  outletName: z.string().nullable(),
  brandId: z.uuid().nullable(),
  brandName: z.string().nullable(),
  validFrom: z.string().datetime(),
  validTo: z.string().datetime().nullable(),
  isActive: z.boolean(),
  clubVisible: z.boolean(),
  clubTag: z.string().nullable(),
  clubMinOrders: z.number().int().nonnegative().nullable(),
  clubMaxOrders: z.number().int().nonnegative().nullable(),
  stats: AdminPromoCodeStatsDtoSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const AdminCreatePromoCodeSchema = z
  .object(promoCodeWriteShape)
  .superRefine(validatePromoCodeWrite);

export const AdminUpdatePromoCodeSchema = z
  .object({
    ...promoCodeWriteShape,
    code: promoCodeWriteShape.code.optional(),
    type: promoCodeWriteShape.type.optional(),
    name: promoCodeWriteShape.name.optional(),
    discountType: promoCodeWriteShape.discountType.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one promo code field must be updated.",
  });

export const adminPromotionIdParamsSchema = z.object({ id: z.uuid() });

export const AdminGiftCardLedgerDtoSchema = z.object({
  id: z.uuid(),
  entryType: giftCardLedgerEntryTypeSchema,
  amountMinor: z.number().int(),
  balanceAfterMinor: z.number().int().nonnegative(),
  note: z.string().nullable(),
  orderId: z.uuid().nullable(),
  orderPublicId: z.string().nullable(),
  paymentId: z.uuid().nullable(),
  actorUserId: z.uuid().nullable(),
  createdAt: z.string().datetime(),
});

export const AdminGiftCardDtoSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  issuedAtOutletId: z.uuid().nullable(),
  issuedAtOutletName: z.string().nullable(),
  recipientName: z.string().nullable(),
  recipientEmail: z.string().email().nullable(),
  initialBalanceMinor: z.number().int().nonnegative(),
  currentBalanceMinor: z.number().int().nonnegative(),
  currencyCode: z.string(),
  market: marketSchema,
  status: giftCardStatusSchema,
  purchasedAt: z.string().datetime(),
  activatedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const AdminGiftCardDetailDtoSchema = AdminGiftCardDtoSchema.extend({
  ledger: z.array(AdminGiftCardLedgerDtoSchema),
});

export const AdminListGiftCardsQuerySchema = z.object({
  scope: z.enum(["all", "issued", "redeemed"]).optional(),
  status: giftCardStatusSchema.optional(),
  search: z.string().trim().min(1).max(80).optional(),
});

export const AdminIssueComplimentaryGiftCardSchema = z.object({
  amountMinor: z.number().int().positive(),
  currencyCode: z
    .string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase()),
  // Gift cards are account-bound stored value, so issuance targets a specific
  // registered account by id (selected via user search) rather than a free-text
  // email/name. The recipient's name/email are read from their account.
  recipientUserId: z.uuid(),
  note: nullableTrimmed(500),
});

/**
 * Customer-facing promo code shown in the signed-in checkout "your coupons"
 * list. Intentionally omits admin-only fields (usage stats, raw limits) and
 * only surfaces what a customer needs to understand and apply the offer.
 */
export const CustomerPromoCodeDtoSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  discountType: promoDiscountTypeSchema,
  amountMinor: z.number().int().nonnegative().nullable(),
  percentageBasisPoints: z.number().int().nonnegative().nullable(),
  maxDiscountMinor: z.number().int().nonnegative().nullable(),
  minimumOrderMinor: z.number().int().nonnegative().nullable(),
  validTo: z.string().datetime().nullable(),
});

export const CustomerPromoCodeListDtoSchema = z.object({
  promoCodes: z.array(CustomerPromoCodeDtoSchema),
});

/**
 * Daddy's Club offer surfaced on the public `/club` page. Unlike regular
 * coupons these are never auto-listed or auto-applied — the customer copies the
 * `code` manually and pastes it at checkout. Audience targeting (order-count
 * window) is enforced server-side, so only eligible offers reach the client.
 */
export const ClubOfferDtoSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  clubTag: z.string().nullable(),
  discountType: promoDiscountTypeSchema,
  amountMinor: z.number().int().nonnegative().nullable(),
  percentageBasisPoints: z.number().int().nonnegative().nullable(),
  maxDiscountMinor: z.number().int().nonnegative().nullable(),
  minimumOrderMinor: z.number().int().nonnegative().nullable(),
  validTo: z.string().datetime().nullable(),
});

export const ClubOfferListDtoSchema = z.object({
  offers: z.array(ClubOfferDtoSchema),
});

/**
 * Customer-facing gift card the signed-in user owns (purchased themselves or
 * received at their account email) with a redeemable balance.
 */
export const CustomerGiftCardDtoSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  currentBalanceMinor: z.number().int().nonnegative(),
  initialBalanceMinor: z.number().int().nonnegative(),
  currencyCode: z.string(),
  status: giftCardStatusSchema,
  expiresAt: z.string().datetime().nullable(),
});

export const CustomerGiftCardListDtoSchema = z.object({
  giftCards: z.array(CustomerGiftCardDtoSchema),
});

/**
 * The denominations a customer can buy in their market. `enabled` is false when
 * the market has no live payment gateway yet (the buy flow shows "coming soon").
 */
export const GiftCardDenominationsDtoSchema = z.object({
  currencyCode: z.string(),
  amountsMinor: z.array(z.number().int().positive()),
  enabled: z.boolean(),
});

/**
 * A customer's request to buy a gift card for a registered recipient account.
 * The recipient is resolved by exact email at the API; arbitrary amounts are
 * rejected against the market's active denominations.
 */
export const GiftCardPurchaseRequestSchema = z.object({
  amountMinor: z.number().int().positive(),
  recipientEmail: z
    .string()
    .trim()
    .min(1)
    .email()
    .transform((value) => value.toLowerCase()),
  message: z.string().trim().max(500).optional(),
});

/**
 * The gateway payment intent the web client uses to confirm a gift card
 * purchase (mirrors the order PublicPaymentIntentDto shape).
 */
export const GiftCardPurchaseIntentDtoSchema = z.object({
  purchaseId: z.uuid(),
  provider: paymentProviderSchema,
  providerRef: z.string(),
  clientSecret: z.string().nullable(),
});

export const giftCardPurchaseStatusSchema = z.enum([
  "pending",
  "paid",
  "failed",
]);

/**
 * A single gift card the signed-in customer has bought (for a friend or
 * themselves), regardless of whether payment has cleared yet.
 */
export const GiftCardPurchaseHistoryItemDtoSchema = z.object({
  id: z.uuid(),
  amountMinor: z.number().int().nonnegative(),
  currencyCode: z.string(),
  status: giftCardPurchaseStatusSchema,
  recipientEmail: z.string().nullable(),
  recipientName: z.string().nullable(),
  message: z.string().nullable(),
  createdAt: z.string().datetime(),
  paidAt: z.string().datetime().nullable(),
});

export const GiftCardPurchaseHistoryDtoSchema = z.object({
  purchases: z.array(GiftCardPurchaseHistoryItemDtoSchema),
});

export const SuperAdminPromotionsQuerySchema = z.object({}).strict();

export const SuperAdminGiftCardsQuerySchema =
  AdminListGiftCardsQuerySchema.strict();

export const SuperAdminCreatePromoCodeSchema =
  AdminCreatePromoCodeSchema.extend({
    outletId: z.uuid().nullable().optional(),
  });

export const SuperAdminGiftCardDenominationConfigDtoSchema = z.object({
  id: z.uuid(),
  market: marketSchema,
  currencyCode: z.string(),
  amountsMinor: z.array(z.number().int().positive()),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const SuperAdminUpdateGiftCardDenominationConfigSchema = z.object({
  currencyCode: z
    .string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase()),
  amountsMinor: z.array(z.number().int().positive()).min(1).max(20),
  isActive: z.boolean().optional(),
});

export const SuperAdminIssueComplimentaryGiftCardSchema =
  AdminIssueComplimentaryGiftCardSchema.extend({
    outletId: z.uuid().nullable().optional(),
  });

export const SuperAdminPromoCodeDetailDtoSchema = AdminPromoCodeDtoSchema;

export const SuperAdminPromoReportDtoSchema = z.object({
  market: marketSchema,
  promoCodeCount: z.number().int().nonnegative(),
  activePromoCodeCount: z.number().int().nonnegative(),
  redemptionCount: z.number().int().nonnegative(),
  totalDiscountMinor: z.number().int().nonnegative(),
  revenueMinor: z.number().int().nonnegative(),
});

export const SuperAdminGiftCardReportDtoSchema = z.object({
  market: marketSchema,
  giftCardCount: z.number().int().nonnegative(),
  activeGiftCardCount: z.number().int().nonnegative(),
  issuedMinor: z.number().int().nonnegative(),
  outstandingBalanceMinor: z.number().int().nonnegative(),
  redeemedMinor: z.number().int().nonnegative(),
});

export const SuperAdminPromotionsOverviewDtoSchema = z.object({
  promoCodes: z.array(AdminPromoCodeDtoSchema),
  giftCards: z.array(AdminGiftCardDtoSchema),
  promoReport: SuperAdminPromoReportDtoSchema,
  giftCardReport: SuperAdminGiftCardReportDtoSchema,
  denominationConfig: SuperAdminGiftCardDenominationConfigDtoSchema.nullable(),
});

export type CustomerPromoCodeDto = z.infer<typeof CustomerPromoCodeDtoSchema>;
export type CustomerPromoCodeListDto = z.infer<
  typeof CustomerPromoCodeListDtoSchema
>;
export type ClubOfferDto = z.infer<typeof ClubOfferDtoSchema>;
export type ClubOfferListDto = z.infer<typeof ClubOfferListDtoSchema>;
export type CustomerGiftCardDto = z.infer<typeof CustomerGiftCardDtoSchema>;
export type CustomerGiftCardListDto = z.infer<
  typeof CustomerGiftCardListDtoSchema
>;
export type GiftCardDenominationsDto = z.infer<
  typeof GiftCardDenominationsDtoSchema
>;
export type GiftCardPurchaseRequest = z.infer<
  typeof GiftCardPurchaseRequestSchema
>;
export type GiftCardPurchaseIntentDto = z.infer<
  typeof GiftCardPurchaseIntentDtoSchema
>;
export type GiftCardPurchaseHistoryItemDto = z.infer<
  typeof GiftCardPurchaseHistoryItemDtoSchema
>;
export type GiftCardPurchaseHistoryDto = z.infer<
  typeof GiftCardPurchaseHistoryDtoSchema
>;
export type PromoCodeType = z.infer<typeof promoCodeTypeSchema>;
export type PromoDiscountType = z.infer<typeof promoDiscountTypeSchema>;
export type GiftCardStatus = z.infer<typeof giftCardStatusSchema>;
export type GiftCardLedgerEntryType = z.infer<
  typeof giftCardLedgerEntryTypeSchema
>;
export type AdminPromoCodeStatsDto = z.infer<
  typeof AdminPromoCodeStatsDtoSchema
>;
export type AdminPromoCodeDto = z.infer<typeof AdminPromoCodeDtoSchema>;
export type AdminCreatePromoCodeInput = z.infer<
  typeof AdminCreatePromoCodeSchema
>;
export type AdminUpdatePromoCodeInput = z.infer<
  typeof AdminUpdatePromoCodeSchema
>;
export type AdminPromotionIdParams = z.infer<
  typeof adminPromotionIdParamsSchema
>;
export type AdminGiftCardDto = z.infer<typeof AdminGiftCardDtoSchema>;
export type AdminGiftCardDetailDto = z.infer<
  typeof AdminGiftCardDetailDtoSchema
>;
export type AdminGiftCardLedgerDto = z.infer<
  typeof AdminGiftCardLedgerDtoSchema
>;
export type AdminListGiftCardsQuery = z.infer<
  typeof AdminListGiftCardsQuerySchema
>;
export type AdminIssueComplimentaryGiftCardInput = z.infer<
  typeof AdminIssueComplimentaryGiftCardSchema
>;
export type SuperAdminPromotionsQuery = z.infer<
  typeof SuperAdminPromotionsQuerySchema
>;
export type SuperAdminGiftCardsQuery = z.infer<
  typeof SuperAdminGiftCardsQuerySchema
>;
export type SuperAdminCreatePromoCodeInput = z.infer<
  typeof SuperAdminCreatePromoCodeSchema
>;
export type SuperAdminGiftCardDenominationConfigDto = z.infer<
  typeof SuperAdminGiftCardDenominationConfigDtoSchema
>;
export type SuperAdminUpdateGiftCardDenominationConfigInput = z.infer<
  typeof SuperAdminUpdateGiftCardDenominationConfigSchema
>;
export type SuperAdminIssueComplimentaryGiftCardInput = z.infer<
  typeof SuperAdminIssueComplimentaryGiftCardSchema
>;
export type SuperAdminPromoCodeDetailDto = z.infer<
  typeof SuperAdminPromoCodeDetailDtoSchema
>;
export type SuperAdminPromoReportDto = z.infer<
  typeof SuperAdminPromoReportDtoSchema
>;
export type SuperAdminGiftCardReportDto = z.infer<
  typeof SuperAdminGiftCardReportDtoSchema
>;
export type SuperAdminPromotionsOverviewDto = z.infer<
  typeof SuperAdminPromotionsOverviewDtoSchema
>;
