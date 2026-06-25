import { Router, type Router as ExpressRouter } from "express";

import { GiftCardPurchaseRequestSchema } from "@repo/shared";

import {
  attachAuthorizationContext,
  requireSignedInUser,
} from "@/modules/auth/authz.middleware.js";
import {
  createAccountGiftCardPurchaseController,
  createSavedAddressController,
  deleteSavedAddressController,
  eraseCurrentAccountController,
  getAccountOrderController,
  getAccountProfileController,
  getCurrentAccountController,
  listAccountGiftCardDenominationsController,
  listAccountGiftCardPurchasesController,
  listAccountGiftCardsController,
  listAccountOrdersController,
  listAccountRefundsController,
  listAccountPromoCodesController,
  listSavedAddressesController,
  updateAccountProfileController,
  updateSavedAddressController,
} from "@/modules/account/account.controller.js";
import { validate } from "@/middleware/validate.js";
import {
  AccountProfileUpdateRequestSchema,
  AccountSavedAddressCreateRequestSchema,
  AccountSavedAddressUpdateRequestSchema,
  accountOrderParamsSchema,
  accountSavedAddressIdParamsSchema,
} from "@/modules/account/account.schemas.js";

export const accountRouter: ExpressRouter = Router();

accountRouter.use(attachAuthorizationContext, requireSignedInUser);

/**
 * @openapi
 * /account/me:
 *   get:
 *     tags: [Account]
 *     summary: Get current account
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Signed-in account details.
 */
accountRouter.get("/me", getCurrentAccountController);

/**
 * @openapi
 * /account/orders:
 *   get:
 *     tags: [Account]
 *     summary: List signed-in customer orders
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Account order history.
 */
accountRouter.get("/orders", listAccountOrdersController);

/**
 * @openapi
 * /account/refunds:
 *   get:
 *     tags: [Account]
 *     summary: List signed-in customer refunds
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Refund history for the signed-in customer.
 */
accountRouter.get("/refunds", listAccountRefundsController);

/**
 * @openapi
 * /account/orders/{publicId}:
 *   get:
 *     tags: [Account]
 *     summary: Get a signed-in customer order
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Account order detail.
 */
accountRouter.get(
  "/orders/:publicId",
  validate({ params: accountOrderParamsSchema }),
  getAccountOrderController,
);

/**
 * @openapi
 * /account/addresses:
 *   get:
 *     tags: [Account]
 *     summary: List saved addresses
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Saved addresses.
 */
accountRouter.get("/addresses", listSavedAddressesController);

/**
 * @openapi
 * /account/addresses:
 *   post:
 *     tags: [Account]
 *     summary: Create a saved address
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       201:
 *         description: Saved address created.
 */
accountRouter.post(
  "/addresses",
  validate({ body: AccountSavedAddressCreateRequestSchema }),
  createSavedAddressController,
);

/**
 * @openapi
 * /account/addresses/{id}:
 *   patch:
 *     tags: [Account]
 *     summary: Update a saved address
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Saved address updated.
 */
accountRouter.patch(
  "/addresses/:id",
  validate({
    params: accountSavedAddressIdParamsSchema,
    body: AccountSavedAddressUpdateRequestSchema,
  }),
  updateSavedAddressController,
);

/**
 * @openapi
 * /account/addresses/{id}:
 *   delete:
 *     tags: [Account]
 *     summary: Delete a saved address
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Saved address deleted.
 */
accountRouter.delete(
  "/addresses/:id",
  validate({ params: accountSavedAddressIdParamsSchema }),
  deleteSavedAddressController,
);

/**
 * @openapi
 * /account/promo-codes:
 *   get:
 *     tags: [Account]
 *     summary: List promo codes usable by the signed-in customer
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Usable promo codes.
 */
accountRouter.get("/promo-codes", listAccountPromoCodesController);

/**
 * @openapi
 * /account/gift-cards:
 *   get:
 *     tags: [Account]
 *     summary: List gift cards owned by the signed-in customer
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Owned gift cards with remaining balance.
 */
accountRouter.get("/gift-cards", listAccountGiftCardsController);

/**
 * @openapi
 * /account/gift-cards/purchases:
 *   get:
 *     tags: [Account]
 *     summary: List gift card purchases made by the signed-in customer
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Gift cards the customer has bought, newest first.
 */
accountRouter.get(
  "/gift-cards/purchases",
  listAccountGiftCardPurchasesController,
);

/**
 * @openapi
 * /account/gift-cards/denominations:
 *   get:
 *     tags: [Account]
 *     summary: List buyable gift card denominations for the current market
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Buyable denominations; `enabled` is false in markets without a live gateway.
 */
accountRouter.get(
  "/gift-cards/denominations",
  listAccountGiftCardDenominationsController,
);

/**
 * @openapi
 * /account/gift-cards/purchase:
 *   post:
 *     tags: [Account]
 *     summary: Buy a gift card for a registered recipient account
 *     parameters:
 *       - in: header
 *         name: Idempotency-Key
 *         required: true
 *         schema:
 *           type: string
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       201:
 *         description: Gateway payment intent for the gift card purchase.
 */
accountRouter.post(
  "/gift-cards/purchase",
  validate({ body: GiftCardPurchaseRequestSchema }),
  createAccountGiftCardPurchaseController,
);

/**
 * @openapi
 * /account/profile:
 *   get:
 *     tags: [Account]
 *     summary: Get customer profile
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Customer profile.
 */
accountRouter.get("/profile", getAccountProfileController);

/**
 * @openapi
 * /account/profile:
 *   patch:
 *     tags: [Account]
 *     summary: Update customer profile
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Customer profile updated.
 */
accountRouter.patch(
  "/profile",
  validate({ body: AccountProfileUpdateRequestSchema }),
  updateAccountProfileController,
);

/**
 * @openapi
 * /account/erasure:
 *   post:
 *     tags: [Account]
 *     summary: Erase current account personal data
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Account personal data erased.
 */
accountRouter.post("/erasure", eraseCurrentAccountController);
