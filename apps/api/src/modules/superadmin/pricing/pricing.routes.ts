import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";

import {
  createPricingRuleController,
  deactivatePricingRuleController,
  listPricingRulesController,
  updatePricingRuleController,
} from "@/modules/superadmin/pricing/pricing.controller.js";
import {
  AdminCreatePricingRuleSchema,
  AdminUpdatePricingRuleSchema,
  adminPricingRuleIdParamsSchema,
} from "@/modules/superadmin/pricing/pricing.schemas.js";

export const pricingRouter: ExpressRouter = Router();

/**
 * @openapi
 * /superadmin/pricing-rules:
 *   get:
 *     tags: [Superadmin]
 *     summary: List pricing rules for the current market
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Pricing rules.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminPricingRuleListResponse'
 */
pricingRouter.get("/", listPricingRulesController);

/**
 * @openapi
 * /superadmin/pricing-rules:
 *   post:
 *     tags: [Superadmin]
 *     summary: Create a pricing rule
 *     security:
 *       - BrowserSession: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminCreatePricingRuleInput'
 *     responses:
 *       201:
 *         description: Pricing rule created.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminPricingRuleResponse'
 */
pricingRouter.post(
  "/",
  validate({ body: AdminCreatePricingRuleSchema }),
  createPricingRuleController,
);

/**
 * @openapi
 * /superadmin/pricing-rules/{id}:
 *   patch:
 *     tags: [Superadmin]
 *     summary: Update a pricing rule
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/PricingRuleIdParam'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdminUpdatePricingRuleInput'
 *     responses:
 *       200:
 *         description: Pricing rule updated.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminPricingRuleResponse'
 */
pricingRouter.patch(
  "/:id",
  validate({
    params: adminPricingRuleIdParamsSchema,
    body: AdminUpdatePricingRuleSchema,
  }),
  updatePricingRuleController,
);

/**
 * @openapi
 * /superadmin/pricing-rules/{id}/deactivate:
 *   post:
 *     tags: [Superadmin]
 *     summary: Deactivate a pricing rule
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/PricingRuleIdParam'
 *     responses:
 *       200:
 *         description: Pricing rule deactivated.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AdminPricingRuleResponse'
 */
pricingRouter.post(
  "/:id/deactivate",
  validate({ params: adminPricingRuleIdParamsSchema }),
  deactivatePricingRuleController,
);
