import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  createAdminPromoCodeController,
  deactivateAdminPromoCodeController,
  getAdminGiftCardDetailController,
  issueComplimentaryGiftCardController,
  listAdminGiftCardsController,
  listAdminPromoCodesController,
  updateAdminPromoCodeController,
} from "@/modules/admin/promotions/promotions.controller.js";
import {
  AdminCreatePromoCodeSchema,
  AdminIssueComplimentaryGiftCardSchema,
  AdminListGiftCardsQuerySchema,
  AdminUpdatePromoCodeSchema,
  adminPromotionIdParamsSchema,
} from "@/modules/admin/promotions/promotions.schemas.js";

export const promotionsRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/promotions/promo-codes:
 *   get:
 *     tags: [Admin Promotions]
 *     summary: List outlet promo and corporate codes with usage stats
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Promo codes.
 */
promotionsRouter.get("/promo-codes", listAdminPromoCodesController);

/**
 * @openapi
 * /admin/promotions/promo-codes:
 *   post:
 *     tags: [Admin Promotions]
 *     summary: Create an outlet promo or corporate code
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       201:
 *         description: Promo code created.
 */
promotionsRouter.post(
  "/promo-codes",
  validate({ body: AdminCreatePromoCodeSchema }),
  createAdminPromoCodeController,
);

/**
 * @openapi
 * /admin/promotions/promo-codes/{id}:
 *   patch:
 *     tags: [Admin Promotions]
 *     summary: Update an outlet promo or corporate code
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Promo code updated.
 */
promotionsRouter.patch(
  "/promo-codes/:id",
  validate({
    params: adminPromotionIdParamsSchema,
    body: AdminUpdatePromoCodeSchema,
  }),
  updateAdminPromoCodeController,
);

/**
 * @openapi
 * /admin/promotions/promo-codes/{id}/deactivate:
 *   post:
 *     tags: [Admin Promotions]
 *     summary: Deactivate an outlet promo or corporate code
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Promo code deactivated.
 */
promotionsRouter.post(
  "/promo-codes/:id/deactivate",
  validate({ params: adminPromotionIdParamsSchema }),
  deactivateAdminPromoCodeController,
);

/**
 * @openapi
 * /admin/promotions/gift-cards:
 *   get:
 *     tags: [Admin Promotions]
 *     summary: List gift cards issued or redeemed at accessible outlets
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Gift cards.
 */
promotionsRouter.get(
  "/gift-cards",
  validate({ query: AdminListGiftCardsQuerySchema }),
  listAdminGiftCardsController,
);

/**
 * @openapi
 * /admin/promotions/gift-cards/complimentary:
 *   post:
 *     tags: [Admin Promotions]
 *     summary: Issue a complimentary outlet gift card
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       201:
 *         description: Gift card issued.
 */
promotionsRouter.post(
  "/gift-cards/complimentary",
  validate({ body: AdminIssueComplimentaryGiftCardSchema }),
  issueComplimentaryGiftCardController,
);

/**
 * @openapi
 * /admin/promotions/gift-cards/{id}:
 *   get:
 *     tags: [Admin Promotions]
 *     summary: Get gift card detail and ledger history
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Gift card detail.
 */
promotionsRouter.get(
  "/gift-cards/:id",
  validate({ params: adminPromotionIdParamsSchema }),
  getAdminGiftCardDetailController,
);
