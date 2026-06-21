import type {
  CustomerFeedbackDto,
  CustomerFeedbackEligibilityDto,
  CustomerFeedbackSubmitRequest,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireValidatedBody,
  requireValidatedParams,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import {
  getFeedbackEligibility,
  submitFeedback,
} from "./feedback.service.js";
import type { FeedbackOrderParams } from "./feedback.schemas.js";

export async function getFeedbackEligibilityController(
  req: Request,
  res: Response,
) {
  const { orderId } = requireValidatedParams<FeedbackOrderParams>(req);
  const eligibility = await getFeedbackEligibility({
    market: readRequestMarket(req),
    publicId: orderId,
    authorization: req.authorization,
    cookieHeader: req.headers.cookie,
  });

  return sendSuccess<CustomerFeedbackEligibilityDto>(res, eligibility);
}

export async function submitFeedbackController(req: Request, res: Response) {
  const { orderId } = requireValidatedParams<FeedbackOrderParams>(req);
  const body = requireValidatedBody<CustomerFeedbackSubmitRequest>(req);
  const feedback = await submitFeedback({
    market: readRequestMarket(req),
    publicId: orderId,
    body,
    authorization: req.authorization,
    cookieHeader: req.headers.cookie,
  });

  return sendSuccess<CustomerFeedbackDto>(res, feedback, { statusCode: 201 });
}
