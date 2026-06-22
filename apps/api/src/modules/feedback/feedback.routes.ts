import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import { attachAuthorizationContext } from "@/modules/auth/authz.middleware.js";

import {
  getFeedbackEligibilityController,
  submitFeedbackController,
} from "./feedback.controller.js";
import {
  CustomerFeedbackSubmitRequestSchema,
  feedbackOrderParamsSchema,
} from "./feedback.schemas.js";

export const feedbackRouter: ExpressRouter = Router();

// Guest-friendly: reuses the orders module's owner/guest-token access rule.
feedbackRouter.use(attachAuthorizationContext);

/**
 * @openapi
 * /feedback/eligibility/{orderId}:
 *   get:
 *     tags: [Feedback]
 *     summary: List which brands in an owned order can still be reviewed
 *     responses:
 *       200:
 *         description: Per-brand feedback eligibility for the order.
 */
feedbackRouter.get(
  "/eligibility/:orderId",
  validate({ params: feedbackOrderParamsSchema }),
  getFeedbackEligibilityController,
);

/**
 * @openapi
 * /feedback/{orderId}:
 *   post:
 *     tags: [Feedback]
 *     summary: Submit customer feedback for one brand in a fulfilled order
 *     responses:
 *       201:
 *         description: Created customer feedback.
 *       409:
 *         description: Brand already reviewed for this order.
 */
feedbackRouter.post(
  "/:orderId",
  validate({
    params: feedbackOrderParamsSchema,
    body: CustomerFeedbackSubmitRequestSchema,
  }),
  submitFeedbackController,
);
