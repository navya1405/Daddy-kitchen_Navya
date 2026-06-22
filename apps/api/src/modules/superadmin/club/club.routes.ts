import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  createSuperAdminClubOfferController,
  deactivateSuperAdminClubOfferController,
  listSuperAdminClubOffersController,
  updateSuperAdminClubOfferController,
} from "@/modules/superadmin/club/club.controller.js";
import {
  AdminUpdatePromoCodeSchema,
  SuperAdminCreatePromoCodeSchema,
  SuperAdminPromotionsQuerySchema,
  adminPromotionIdParamsSchema,
} from "@/modules/superadmin/club/club.schemas.js";

export const superAdminClubRouter: ExpressRouter = Router();

superAdminClubRouter.get(
  "/offers",
  validate({ query: SuperAdminPromotionsQuerySchema }),
  listSuperAdminClubOffersController,
);

superAdminClubRouter.post(
  "/offers",
  validate({ body: SuperAdminCreatePromoCodeSchema }),
  createSuperAdminClubOfferController,
);

superAdminClubRouter.patch(
  "/offers/:id",
  validate({
    params: adminPromotionIdParamsSchema,
    body: AdminUpdatePromoCodeSchema,
  }),
  updateSuperAdminClubOfferController,
);

superAdminClubRouter.post(
  "/offers/:id/deactivate",
  validate({ params: adminPromotionIdParamsSchema }),
  deactivateSuperAdminClubOfferController,
);
