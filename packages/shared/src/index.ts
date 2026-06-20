import { z } from "zod";

export const markets = ["UK", "IN"] as const;
export const appStages = ["development", "staging", "production"] as const;
export const paymentProviders = ["stripe", "razorpay"] as const;
export const taxModes = ["VAT", "GST"] as const;
export const addressCodeModes = ["postcode", "pincode"] as const;
export const orderStatuses = [
  "placed",
  "preparing",
  "ready",
  "completed",
] as const;

export type Market = (typeof markets)[number];
export type AppStage = (typeof appStages)[number];
export type PaymentProvider = (typeof paymentProviders)[number];
export type TaxMode = (typeof taxModes)[number];
export type AddressCodeMode = (typeof addressCodeModes)[number];
export type OrderStatus = (typeof orderStatuses)[number];

export const MarketSchema = z.enum(markets);
export const AppStageSchema = z.enum(appStages);
export const PaymentProviderSchema = z.enum(paymentProviders);
export const TaxModeSchema = z.enum(taxModes);
export const AddressCodeModeSchema = z.enum(addressCodeModes);
export const OrderStatusSchema = z.enum(orderStatuses);

export const marketDefaults = {
  UK: {
    currency: "GBP",
    taxMode: "VAT",
    paymentProvider: "stripe",
    addressCodeMode: "postcode",
    locale: "en-GB",
    timezone: "Europe/London",
  },
  IN: {
    currency: "INR",
    taxMode: "GST",
    paymentProvider: "razorpay",
    addressCodeMode: "pincode",
    locale: "en-IN",
    timezone: "Asia/Kolkata",
  },
} as const satisfies Record<
  Market,
  {
    currency: string;
    taxMode: TaxMode;
    paymentProvider: PaymentProvider;
    addressCodeMode: AddressCodeMode;
    locale: string;
    timezone: string;
  }
>;

export type ApiSuccess<T> = {
  data: T;
  meta?: Record<string, unknown>;
};

export type ApiError = {
  error: {
    code: string;
    message: string;
    details?: Array<Record<string, unknown>>;
  };
};

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.record(z.string(), z.unknown())).optional(),
  }),
});

export const healthStatusSchema = z.object({
  status: z.literal("ok"),
  app: z.string(),
  market: MarketSchema,
  stage: AppStageSchema,
  timestamp: z.string(),
});

export const authMembershipRoleSchema = z.enum([
  "super_admin",
  "owner",
  "outlet_admin",
  "kitchen_staff",
  "counter_staff",
  "delivery_staff",
  "reports_viewer",
]);

export const authorizedOutletSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  city: z.string().nullable(),
});

export const protectedAccountDataSchema = z.object({
  message: z.string(),
  market: MarketSchema,
  user: z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.email(),
  }),
  memberships: z.array(
    z.object({
      id: z.uuid(),
      role: authMembershipRoleSchema,
      outletCode: z.string().nullable(),
      outletName: z.string().nullable(),
    }),
  ),
});

export const protectedAdminDataSchema = z.object({
  message: z.string(),
  market: MarketSchema,
  role: z.enum(["outlet_admin", "super_admin"]),
  user: z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.email(),
  }),
  accessibleOutlets: z.array(authorizedOutletSchema),
  permissions: z.array(z.string()),
});

export const protectedSuperAdminDataSchema = z.object({
  message: z.string(),
  market: MarketSchema,
  role: z.literal("super_admin"),
  user: z.object({
    id: z.uuid(),
    name: z.string(),
    email: z.email(),
  }),
  accessibleOutlets: z.array(authorizedOutletSchema),
  controls: z.array(z.string()),
});

export type ProtectedAccountData = z.infer<typeof protectedAccountDataSchema>;
export type ProtectedAdminData = z.infer<typeof protectedAdminDataSchema>;
export type ProtectedSuperAdminData = z.infer<
  typeof protectedSuperAdminDataSchema
>;

export const regionCookieName = "dk_region";
export const marketCookieName = "dk_market";

export function createApiSuccess<T>(
  data: T,
  meta?: Record<string, unknown>,
): ApiSuccess<T> {
  return meta ? { data, meta } : { data };
}

export function createApiError(
  code: string,
  message: string,
  details?: Array<Record<string, unknown>>,
): ApiError {
  return {
    error: {
      code,
      message,
      details,
    },
  };
}

export function normalizeMarketInput(value: string): Market | null {
  const normalized = value.trim().toUpperCase();
  return normalized === "UK" || normalized === "IN" ? normalized : null;
}

export {
  AccountOrderDetailDtoSchema,
  AccountOrderListDtoSchema,
  AccountOrderSummaryDtoSchema,
  AccountProfileDtoSchema,
  AccountProfileUpdateRequestSchema,
  AccountSavedAddressCreateRequestSchema,
  AccountSavedAddressDtoSchema,
  AccountSavedAddressListDtoSchema,
  AccountSavedAddressUpdateRequestSchema,
  accountOrderParamsSchema,
  accountSavedAddressIdParamsSchema,
  type AccountOrderDetailDto,
  type AccountOrderListDto,
  type AccountOrderParams,
  type AccountOrderSummaryDto,
  type AccountProfileDto,
  type AccountProfileUpdateRequest,
  type AccountSavedAddressCreateRequest,
  type AccountSavedAddressDto,
  type AccountSavedAddressIdParams,
  type AccountSavedAddressListDto,
  type AccountSavedAddressUpdateRequest,
} from "./schemas/account";

export {
  AdminCreateOutletSchema,
  AdminCreateStaffRoleAssignmentSchema,
  AdminStaffRoleAssignmentDtoSchema,
  AdminStaffRoleSchema,
  AdminStaffUserDtoSchema,
  AdminUpdateStaffRoleAssignmentSchema,
  AdminUpdateOutletSchema,
  AdminGrantOutletAccessSchema,
  adminCreateStaffRoleAssignmentSchema,
  adminCreateOutletSchema,
  adminStaffRoleAssignmentDtoSchema,
  adminStaffRoleSchema,
  adminStaffUserDtoSchema,
  adminUpdateStaffRoleAssignmentSchema,
  adminUpdateOutletSchema,
  adminGrantOutletAccessSchema,
  OutletDtoSchema,
  outletDtoSchema,
  BasicUserDtoSchema,
  basicUserDtoSchema,
  OutletMembershipDtoSchema,
  outletMembershipDtoSchema,
  type AdminCreateOutletInput,
  type AdminCreateStaffRoleAssignmentInput,
  type AdminStaffRole,
  type AdminStaffRoleAssignmentDto,
  type AdminStaffUserDto,
  type AdminUpdateStaffRoleAssignmentInput,
  type AdminUpdateOutletInput,
  type AdminGrantOutletAccessInput,
  type OutletDto,
  type BasicUserDto,
  type OutletMembershipDto,
} from "./schemas/organization";

export {
  PublicDeliveryZoneDtoSchema,
  PublicOutletMetadataDtoSchema,
  PublicOutletStatusDtoSchema,
  publicOutletLookupParamsSchema,
  publicDeliveryZoneDtoSchema,
  publicOutletMetadataDtoSchema,
  publicOutletStatusDtoSchema,
  marketSchema,
  publicOutletCodeSchema,
  type PublicDeliveryZoneDto,
  type PublicOutletMetadataDto,
  type PublicOutletStatusDto,
  type PublicOutletLookupParams,
} from "./schemas/metadata";

export {
  PublicServiceabilityRequestSchema,
  PublicServiceabilityOutletDtoSchema,
  PublicServiceabilityZoneDtoSchema,
  PublicServiceabilityResultDtoSchema,
  publicServiceabilityRequestSchema,
  publicServiceabilityOutletDtoSchema,
  publicServiceabilityZoneDtoSchema,
  publicServiceabilityResultDtoSchema,
  type PublicServiceabilityRequest,
  type PublicServiceabilityOutletDto,
  type PublicServiceabilityZoneDto,
  type PublicServiceabilityResultDto,
} from "./schemas/serviceability";

export {
  PublicCheckoutQuoteRequestSchema,
  PublicCheckoutAdjustmentDtoSchema,
  PublicCheckoutDonationOptionDtoSchema,
  PublicCheckoutPreOrderDtoSchema,
  PublicOrderPreOrderSummaryDtoSchema,
  PublicCheckoutTotalsDtoSchema,
  PublicCheckoutQuoteDtoSchema,
  PublicOrderCreateRequestSchema,
  PublicOrderPaymentSummaryDtoSchema,
  PublicOrderCreateDtoSchema,
  PublicGuestTrackedOrderListDtoSchema,
  PublicGuestTrackedOrderSummaryDtoSchema,
  PublicOrderDetailItemDtoSchema,
  PublicOrderTimelineEventDtoSchema,
  PublicOrderDetailDtoSchema,
  PublicOrderTimelineDtoSchema,
  PublicOrderCancelRequestSchema,
  PublicOrderCancelDtoSchema,
  publicOrderPaymentMethodSchema,
  publicCustomerOrderStatusSchema,
  type PublicCheckoutQuoteRequest,
  type PublicCheckoutAdjustmentDto,
  type PublicCheckoutDonationOptionDto,
  type PublicCheckoutPreOrderDto,
  type PublicOrderPreOrderSummaryDto,
  type PublicCheckoutTotalsDto,
  type PublicCheckoutQuoteDto,
  type PublicOrderPaymentMethod,
  type PublicCustomerOrderStatus,
  type PublicOrderCreateRequest,
  type PublicOrderPaymentSummaryDto,
  type PublicOrderCreateDto,
  type PublicGuestTrackedOrderListDto,
  type PublicGuestTrackedOrderSummaryDto,
  type PublicOrderDetailItemDto,
  type PublicOrderTimelineEventDto,
  type PublicOrderDetailDto,
  type PublicOrderTimelineDto,
  type PublicOrderCancelRequest,
  type PublicOrderCancelDto,
} from "./schemas/checkout";

export {
  NormalizedWebhookEventSchema,
  PaymentRefundDtoSchema,
  PaymentRefundRequestSchema,
  PublicPaymentIntentDtoSchema,
  PublicPaymentIntentRequestSchema,
  normalizedWebhookEventKindSchema,
  paymentStatusSchema,
  paymentTypeSchema,
  paymentWebhookProviderParamsSchema,
  refundStatusSchema,
  type NormalizedWebhookEvent,
  type NormalizedWebhookEventKind,
  type PaymentRefundDto,
  type PaymentRefundRequest,
  type PaymentStatus,
  type PaymentType,
  type PaymentWebhookProviderParams,
  type PublicPaymentIntentDto,
  type PublicPaymentIntentRequest,
  type RefundStatus,
} from "./schemas/payment";

export {
  AdminCreatePricingRuleSchema,
  AdminPricingRuleDtoSchema,
  AdminUpdatePricingRuleSchema,
  adminPricingRuleIdParamsSchema,
  donationRuleMetadataSchema,
  pricingCalculationTypeSchema,
  pricingRuleAppliesToSchema,
  pricingRuleKindSchema,
  pricingRuleMetadataSchema,
  validateMergedPricingRule,
  type AdminCreatePricingRuleInput,
  type AdminPricingRuleDto,
  type AdminPricingRuleIdParams,
  type AdminUpdatePricingRuleInput,
  type DonationRuleMetadata,
  type PricingCalculationType,
  type PricingRuleAppliesTo,
  type PricingRuleKind,
  type PricingRuleMetadata,
} from "./schemas/pricing";

export {
  kdsStationSchema,
  kdsViewSchema,
  kdsOrderTimingSchema,
  kdsPreorderStateSchema,
  kdsOrderItemStatusSchema,
  kdsDeliveryStatusSchema,
  kdsCollectBalanceMethodSchema,
  KdsOutletDtoSchema,
  KdsOrderItemDtoSchema,
  KdsPaymentSummaryDtoSchema,
  KdsDeliveryAssignmentDtoSchema,
  KdsPreOrderDtoSchema,
  KdsOrderCardDtoSchema,
  KdsPreorderPlanningBrandDtoSchema,
  KdsPreorderPlanningProductDtoSchema,
  KdsPreorderPlanningScheduleDtoSchema,
  KdsPreorderPlanningDtoSchema,
  KdsOrderListDtoSchema,
  KdsStatusLogDtoSchema,
  KdsPaymentDtoSchema,
  KdsOrderDetailDtoSchema,
  KdsOrderStatusRequestSchema,
  KdsOrderCancelRequestSchema,
  KdsOrderAcceptRequestSchema,
  KdsOrderItemStatusRequestSchema,
  KdsCollectBalanceRequestSchema,
  KdsHandoverRequestSchema,
  KdsDeliveryAssignmentRequestSchema,
  KdsDeliveryStatusRequestSchema,
  type KdsStation,
  type KdsView,
  type KdsOrderTiming,
  type KdsPreorderState,
  type KdsOrderItemStatus,
  type KdsDeliveryStatus,
  type KdsCollectBalanceMethod,
  type KdsOutletDto,
  type KdsOrderItemDto,
  type KdsPaymentSummaryDto,
  type KdsDeliveryAssignmentDto,
  type KdsPreOrderDto,
  type KdsOrderCardDto,
  type KdsPreorderPlanningBrandDto,
  type KdsPreorderPlanningProductDto,
  type KdsPreorderPlanningScheduleDto,
  type KdsPreorderPlanningDto,
  type KdsOrderListDto,
  type KdsStatusLogDto,
  type KdsPaymentDto,
  type KdsOrderDetailDto,
  type KdsOrderStatusRequest,
  type KdsOrderCancelRequest,
  type KdsOrderAcceptRequest,
  type KdsOrderItemStatusRequest,
  type KdsCollectBalanceRequest,
  type KdsHandoverRequest,
  type KdsDeliveryAssignmentRequest,
  type KdsDeliveryStatusRequest,
} from "./schemas/kds";

export {
  kitchenStatusSchema,
  menuItemFoodTypeSchema,
  preOrderModeSchema,
  publicPreOrderModeSchema,
  preOrderDepositTypeSchema,
  preOrderCatalogAvailabilitySchema,
  publicOrderTimingSchema,
  publicFulfillmentTypeSchema,
  publicMenuItemSortSchema,
  KitchenDtoSchema,
  AdminUpdateKitchenStatusSchema,
  kitchenIdParamsSchema,
  PublicKitchenDtoSchema,
  publicOutletParamsSchema,
  PublicListKitchensQuerySchema,
  CategoryDtoSchema,
  AdminCreateCategorySchema,
  AdminUpdateCategorySchema,
  kitchenCategoryParamsSchema,
  kitchenCategoryIdParamsSchema,
  PublicCategoryDtoSchema,
  publicKitchenCategoryParamsSchema,
  PublicListCategoriesQuerySchema,
  PublicListOutletCategoriesQuerySchema,
  MenuItemDtoSchema,
  menuItemStatusFilterSchema,
  AdminListMenuItemsQuerySchema,
  PublicMenuItemDtoSchema,
  PublicListMenuItemsQuerySchema,
  PublicListPreOrderSlotsQuerySchema,
  PublicPreorderQuerySchema,
  PublicPreorderHomeQuerySchema,
  PublicPreorderSearchQuerySchema,
  PublicCatalogHomeQuerySchema,
  PublicHomepageBootstrapQuerySchema,
  PublicPreOrderSlotDtoSchema,
  publicMenuItemParamsSchema,
  publicKitchenSlugParamsSchema,
  PublicCatalogHomeDtoSchema,
  PublicKitchenMenuDtoSchema,
  PublicPreorderHomeDtoSchema,
  PublicPreorderKitchenMenuDtoSchema,
  PublicHomepageBootstrapDtoSchema,
  PublicCartValidateItemSchema,
  PublicCartValidateRequestSchema,
  PublicCartValidatedLineDtoSchema,
  PublicCartUnavailableItemDtoSchema,
  PublicCartValidationDtoSchema,
  AdminCreateMenuItemSchema,
  AdminUpdateMenuItemSchema,
  AdminUpdateMenuItemPriceSchema,
  AdminUpdateMenuItemStatusSchema,
  AdminPreOrderSlotItemDtoSchema,
  AdminPreOrderSlotDtoSchema,
  AdminListPreOrderSlotsQuerySchema,
  AdminCreatePreOrderSlotSchema,
  AdminUpdatePreOrderSlotSchema,
  AdminCreatePreOrderSlotItemSchema,
  AdminUpdatePreOrderSlotItemSchema,
  adminPreOrderSlotIdParamsSchema,
  adminPreOrderSlotItemIdParamsSchema,
  AdminPreOrderDashboardQuerySchema,
  AdminPreOrderDashboardSlotDtoSchema,
  AdminPreOrderDashboardDtoSchema,
  AdminPreOrderTemplateItemDtoSchema,
  AdminPreOrderTemplateDtoSchema,
  AdminListPreOrderTemplatesQuerySchema,
  AdminCreatePreOrderTemplateSchema,
  AdminUpdatePreOrderTemplateSchema,
  AdminCreatePreOrderTemplateItemSchema,
  AdminUpdatePreOrderTemplateItemSchema,
  AdminPublishPreOrderTemplateDateSchema,
  AdminPublishPreOrderTemplateSchema,
  AdminPublishPreOrderTemplateResultEntryDtoSchema,
  AdminPublishPreOrderTemplateResultDtoSchema,
  adminPreOrderTemplateIdParamsSchema,
  adminPreOrderTemplateItemIdParamsSchema,
  menuItemIdParamsSchema,
  type KitchenStatus,
  type MenuItemFoodType,
  type PreOrderMode,
  type PublicPreOrderMode,
  type PreOrderDepositType,
  type PreOrderCatalogAvailability,
  type PublicOrderTiming,
  type PublicFulfillmentType,
  type PublicMenuItemSort,
  type KitchenDto,
  type AdminUpdateKitchenStatusInput,
  type PublicKitchenDto,
  type PublicListKitchensQuery,
  type CategoryDto,
  type AdminCreateCategoryInput,
  type AdminUpdateCategoryInput,
  type PublicCategoryDto,
  type PublicListCategoriesQuery,
  type PublicListOutletCategoriesQuery,
  type MenuItemDto,
  type MenuItemStatusFilter,
  type AdminListMenuItemsQuery,
  type PublicMenuItemDto,
  type PublicListMenuItemsQuery,
  type PublicMenuItemParams,
  type PublicKitchenSlugParams,
  type PublicListPreOrderSlotsQuery,
  type PublicPreorderQuery,
  type PublicPreorderHomeQuery,
  type PublicPreorderSearchQuery,
  type PublicPreOrderSlotDto,
  type PublicCatalogHomeQuery,
  type PublicHomepageBootstrapQuery,
  type PublicCatalogHomeDto,
  type PublicKitchenMenuDto,
  type PublicPreorderHomeDto,
  type PublicPreorderKitchenMenuDto,
  type PublicHomepageBootstrapDto,
  type PublicCartValidateItem,
  type PublicCartValidateRequest,
  type PublicCartValidatedLineDto,
  type PublicCartUnavailableItemDto,
  type PublicCartValidationDto,
  type AdminCreateMenuItemInput,
  type AdminUpdateMenuItemInput,
  type AdminUpdateMenuItemPriceInput,
  type AdminUpdateMenuItemStatusInput,
  type AdminPreOrderSlotItemDto,
  type AdminPreOrderSlotDto,
  type AdminListPreOrderSlotsQuery,
  type AdminCreatePreOrderSlotInput,
  type AdminUpdatePreOrderSlotInput,
  type AdminCreatePreOrderSlotItemInput,
  type AdminUpdatePreOrderSlotItemInput,
  type AdminPreOrderSlotIdParams,
  type AdminPreOrderSlotItemIdParams,
  type AdminPreOrderDashboardQuery,
  type AdminPreOrderDashboardSlotDto,
  type AdminPreOrderDashboardDto,
  type AdminPreOrderTemplateItemDto,
  type AdminPreOrderTemplateDto,
  type AdminListPreOrderTemplatesQuery,
  type AdminCreatePreOrderTemplateInput,
  type AdminUpdatePreOrderTemplateInput,
  type AdminCreatePreOrderTemplateItemInput,
  type AdminUpdatePreOrderTemplateItemInput,
  type AdminPublishPreOrderTemplateDate,
  type AdminPublishPreOrderTemplateInput,
  type AdminPublishPreOrderTemplateResultEntryDto,
  type AdminPublishPreOrderTemplateResultDto,
  type AdminPreOrderTemplateIdParams,
  type AdminPreOrderTemplateItemIdParams,
} from "./schemas/catalog";

export {
  mediaTargetSchema,
  publicMediaTargets,
  privateMediaTargets,
  mediaTargetMimeTypes,
  mediaTargetMaxSize,
  PresignedUploadRequestSchema,
  ConfirmUploadRequestSchema,
  DeleteMediaByUrlRequestSchema,
  PresignedUploadResponseSchema,
  MediaDownloadQuerySchema,
  MediaDownloadResponseSchema,
  MediaAssetDtoSchema,
  type MediaTarget,
  type PresignedUploadRequest,
  type ConfirmUploadRequest,
  type DeleteMediaByUrlRequest,
  type PresignedUploadResponse,
  type MediaDownloadQuery,
  type MediaDownloadResponse,
  type MediaAssetDto,
} from "./schemas/media";

export {
  AdminBannerDtoSchema,
  AdminCreateBannerSchema,
  AdminUpdateBannerSchema,
  adminBannerIdParamsSchema,
  type AdminBannerDto,
  type AdminCreateBannerInput,
  type AdminUpdateBannerInput,
  type AdminBannerIdParams,
} from "./schemas/banner";

export {
  AdminCreatePromoCodeSchema,
  AdminGiftCardDetailDtoSchema,
  AdminGiftCardDtoSchema,
  AdminGiftCardLedgerDtoSchema,
  AdminIssueComplimentaryGiftCardSchema,
  AdminListGiftCardsQuerySchema,
  AdminPromoCodeDtoSchema,
  AdminPromoCodeStatsDtoSchema,
  AdminUpdatePromoCodeSchema,
  CustomerPromoCodeDtoSchema,
  CustomerPromoCodeListDtoSchema,
  CustomerGiftCardDtoSchema,
  CustomerGiftCardListDtoSchema,
  SuperAdminGiftCardDenominationConfigDtoSchema,
  SuperAdminGiftCardReportDtoSchema,
  SuperAdminGiftCardsQuerySchema,
  SuperAdminCreatePromoCodeSchema,
  SuperAdminIssueComplimentaryGiftCardSchema,
  SuperAdminPromoCodeDetailDtoSchema,
  SuperAdminPromoReportDtoSchema,
  SuperAdminPromotionsOverviewDtoSchema,
  SuperAdminPromotionsQuerySchema,
  SuperAdminUpdateGiftCardDenominationConfigSchema,
  adminPromotionIdParamsSchema,
  giftCardLedgerEntryTypeSchema,
  giftCardStatusSchema,
  promoCodeTypeSchema,
  promoDiscountTypeSchema,
  validatePromoCodeWrite,
  type AdminCreatePromoCodeInput,
  type AdminGiftCardDetailDto,
  type AdminGiftCardDto,
  type AdminGiftCardLedgerDto,
  type AdminIssueComplimentaryGiftCardInput,
  type AdminListGiftCardsQuery,
  type AdminPromoCodeDto,
  type AdminPromoCodeStatsDto,
  type AdminPromotionIdParams,
  type AdminUpdatePromoCodeInput,
  type CustomerPromoCodeDto,
  type CustomerPromoCodeListDto,
  type CustomerGiftCardDto,
  type CustomerGiftCardListDto,
  type SuperAdminGiftCardDenominationConfigDto,
  type SuperAdminGiftCardReportDto,
  type SuperAdminGiftCardsQuery,
  type SuperAdminCreatePromoCodeInput,
  type SuperAdminIssueComplimentaryGiftCardInput,
  type SuperAdminPromoCodeDetailDto,
  type SuperAdminPromoReportDto,
  type SuperAdminPromotionsOverviewDto,
  type SuperAdminPromotionsQuery,
  type SuperAdminUpdateGiftCardDenominationConfigInput,
  type GiftCardLedgerEntryType,
  type GiftCardStatus,
  type PromoCodeType,
  type PromoDiscountType,
} from "./schemas/promotions";

export {
  BrandDtoSchema,
  AdminCreateBrandSchema,
  AdminUpdateBrandSchema,
  adminBrandIdParamsSchema,
  type BrandDto,
  type AdminCreateBrandInput,
  type AdminUpdateBrandInput,
  type AdminBrandIdParams,
} from "./schemas/brand";

export {
  deliveryAssignmentBucketSchema,
  deliveryVehicleTypeSchema,
  DeliveryOrderCardDtoSchema,
  DeliveryPickupDtoSchema,
  DeliveryDropDtoSchema,
  DeliveryOrderDetailDtoSchema,
  DeliveryProfileVehicleSchema,
  DeliveryProfileOutletSchema,
  DeliveryProfileDtoSchema,
  DeliveryStaffAvailabilityDtoSchema,
  DeliveryHistoryQuerySchema,
  DeliveryListQuerySchema,
  DeliveryFailedRequestSchema,
  DeliveryListResponseSchema,
  DeliveryDetailResponseSchema,
  DeliveryProfileResponseSchema,
  DeliveryStaffAvailabilityListResponseSchema,
  type DeliveryAssignmentBucket,
  type DeliveryVehicleType,
  type DeliveryOrderCardDto,
  type DeliveryPickupDto,
  type DeliveryDropDto,
  type DeliveryOrderDetailDto,
  type DeliveryProfileVehicle,
  type DeliveryProfileOutlet,
  type DeliveryProfileDto,
  type DeliveryStaffAvailabilityDto,
  type DeliveryHistoryQuery,
  type DeliveryListQuery,
  type DeliveryFailedRequest,
} from "./schemas/delivery";
