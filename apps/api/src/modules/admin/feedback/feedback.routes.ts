import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  getAdminFeedbackItemController,
  hideAdminFeedbackController,
  listAdminFeedbackController,
  replyAdminFeedbackController,
  unhideAdminFeedbackController,
} from "@/modules/admin/feedback/feedback.controller.js";
import {
  AdminFeedbackListQuerySchema,
  AdminFeedbackReplyRequestSchema,
  adminFeedbackIdParamsSchema,
  adminFeedbackMenuItemParamsSchema,
} from "@/modules/admin/feedback/feedback.schemas.js";

export const adminFeedbackRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/feedback:
 *   get:
 *     tags: [Admin Feedback]
 *     summary: List outlet customer reviews with status tabs, search, and pagination
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Paginated outlet feedback with per-status counts.
 */
adminFeedbackRouter.get(
  "/",
  validate({ query: AdminFeedbackListQuerySchema }),
  listAdminFeedbackController,
);

/**
 * @openapi
 * /admin/feedback/items/{menuItemId}:
 *   get:
 *     tags: [Admin Feedback]
 *     summary: Per-menu-item feedback detail with star histogram and review cards
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Item feedback detail.
 */
adminFeedbackRouter.get(
  "/items/:menuItemId",
  validate({ params: adminFeedbackMenuItemParamsSchema }),
  getAdminFeedbackItemController,
);

/**
 * @openapi
 * /admin/feedback/{id}/reply:
 *   post:
 *     tags: [Admin Feedback]
 *     summary: Reply to a review and mark it responded
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       201:
 *         description: Updated feedback row with the new reply.
 */
adminFeedbackRouter.post(
  "/:id/reply",
  validate({
    params: adminFeedbackIdParamsSchema,
    body: AdminFeedbackReplyRequestSchema,
  }),
  replyAdminFeedbackController,
);

/**
 * @openapi
 * /admin/feedback/{id}/hide:
 *   post:
 *     tags: [Admin Feedback]
 *     summary: Hide a review from customer-facing review surfaces
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Updated feedback row marked hidden.
 */
adminFeedbackRouter.post(
  "/:id/hide",
  validate({ params: adminFeedbackIdParamsSchema }),
  hideAdminFeedbackController,
);

/**
 * @openapi
 * /admin/feedback/{id}/unhide:
 *   post:
 *     tags: [Admin Feedback]
 *     summary: Restore a hidden review to pending or responded
 *     security:
 *       - BrowserSession: []
 *     responses:
 *       200:
 *         description: Updated feedback row restored from hidden.
 */
adminFeedbackRouter.post(
  "/:id/unhide",
  validate({ params: adminFeedbackIdParamsSchema }),
  unhideAdminFeedbackController,
);
