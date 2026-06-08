import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  createSuperAdminPromoCodeController,
  deactivateSuperAdminPromoCodeController,
  getSuperAdminGiftCardDetailController,
  getSuperAdminGiftCardReportsController,
  getSuperAdminPromoCodeDetailController,
  getSuperAdminPromoReportsController,
  getSuperAdminPromotionsOverviewController,
  issueSuperAdminComplimentaryGiftCardController,
  listSuperAdminGiftCardDenominationConfigsController,
  listSuperAdminGiftCardsController,
  listSuperAdminPromoCodesController,
  updateSuperAdminGiftCardDenominationConfigController,
  updateSuperAdminPromoCodeController,
} from "@/modules/superadmin/promotions/promotions.controller.js";
import {
  AdminUpdatePromoCodeSchema,
  SuperAdminCreatePromoCodeSchema,
  SuperAdminGiftCardsQuerySchema,
  SuperAdminIssueComplimentaryGiftCardSchema,
  SuperAdminPromotionsQuerySchema,
  SuperAdminUpdateGiftCardDenominationConfigSchema,
  adminPromotionIdParamsSchema,
} from "@/modules/superadmin/promotions/promotions.schemas.js";

export const superAdminPromotionsRouter: ExpressRouter = Router();

superAdminPromotionsRouter.get(
  "/",
  validate({ query: SuperAdminPromotionsQuerySchema }),
  getSuperAdminPromotionsOverviewController,
);

superAdminPromotionsRouter.get(
  "/promo-codes",
  validate({ query: SuperAdminPromotionsQuerySchema }),
  listSuperAdminPromoCodesController,
);

superAdminPromotionsRouter.post(
  "/promo-codes",
  validate({ body: SuperAdminCreatePromoCodeSchema }),
  createSuperAdminPromoCodeController,
);

superAdminPromotionsRouter.get(
  "/promo-codes/:id",
  validate({ params: adminPromotionIdParamsSchema }),
  getSuperAdminPromoCodeDetailController,
);

superAdminPromotionsRouter.patch(
  "/promo-codes/:id",
  validate({
    params: adminPromotionIdParamsSchema,
    body: AdminUpdatePromoCodeSchema,
  }),
  updateSuperAdminPromoCodeController,
);

superAdminPromotionsRouter.post(
  "/promo-codes/:id/deactivate",
  validate({ params: adminPromotionIdParamsSchema }),
  deactivateSuperAdminPromoCodeController,
);

superAdminPromotionsRouter.get(
  "/gift-cards",
  validate({ query: SuperAdminGiftCardsQuerySchema }),
  listSuperAdminGiftCardsController,
);

superAdminPromotionsRouter.post(
  "/gift-cards/complimentary",
  validate({ body: SuperAdminIssueComplimentaryGiftCardSchema }),
  issueSuperAdminComplimentaryGiftCardController,
);

superAdminPromotionsRouter.get(
  "/gift-cards/:id",
  validate({ params: adminPromotionIdParamsSchema }),
  getSuperAdminGiftCardDetailController,
);

superAdminPromotionsRouter.get(
  "/reports/promo-codes",
  validate({ query: SuperAdminPromotionsQuerySchema }),
  getSuperAdminPromoReportsController,
);

superAdminPromotionsRouter.get(
  "/reports/gift-cards",
  validate({ query: SuperAdminPromotionsQuerySchema }),
  getSuperAdminGiftCardReportsController,
);

superAdminPromotionsRouter.get(
  "/gift-card-denominations",
  validate({ query: SuperAdminPromotionsQuerySchema }),
  listSuperAdminGiftCardDenominationConfigsController,
);

superAdminPromotionsRouter.put(
  "/gift-card-denominations",
  validate({ body: SuperAdminUpdateGiftCardDenominationConfigSchema }),
  updateSuperAdminGiftCardDenominationConfigController,
);
