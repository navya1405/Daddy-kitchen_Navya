import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";

import {
  getAdminRefundDetailController,
  listAdminRefundsController,
  retryAdminRefundController,
} from "./refunds.controller.js";
import {
  AdminRefundListQuerySchema,
  adminRefundIdParamsSchema,
} from "./refunds.schemas.js";

export const adminRefundsRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/refunds:
 *   get:
 *     tags: [Admin Refunds]
 *     summary: List outlet-scoped refund requests
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Paginated refund list.
 */
adminRefundsRouter.get(
  "/",
  validate({ query: AdminRefundListQuerySchema }),
  listAdminRefundsController,
);

/**
 * @openapi
 * /admin/refunds/{id}:
 *   get:
 *     tags: [Admin Refunds]
 *     summary: Get refund detail
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Refund detail.
 */
adminRefundsRouter.get(
  "/:id",
  validate({ params: adminRefundIdParamsSchema }),
  getAdminRefundDetailController,
);

/**
 * @openapi
 * /admin/refunds/{id}/retry:
 *   post:
 *     tags: [Admin Refunds]
 *     summary: Queue a failed refund for retry
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Updated refund detail.
 */
adminRefundsRouter.post(
  "/:id/retry",
  validate({ params: adminRefundIdParamsSchema }),
  retryAdminRefundController,
);
