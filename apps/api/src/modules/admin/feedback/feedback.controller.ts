import type {
  AdminFeedbackIdParams,
  AdminFeedbackListQuery,
  AdminFeedbackMenuItemParams,
  AdminFeedbackReplyRequest,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  getAdminFeedbackItemDetail,
  listAdminFeedback,
  replyToAdminFeedback,
  setAdminFeedbackHidden,
} from "@/modules/admin/feedback/feedback.service.js";

export async function listAdminFeedbackController(req: Request, res: Response) {
  const query = requireValidatedQuery<AdminFeedbackListQuery>(req);

  return sendSuccess(
    res,
    await listAdminFeedback(
      requireAuthorization(req),
      readRequestMarket(req),
      query,
    ),
  );
}

export async function replyAdminFeedbackController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminFeedbackIdParams>(req);
  const body = requireValidatedBody<AdminFeedbackReplyRequest>(req);

  return sendSuccess(
    res,
    await replyToAdminFeedback({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      feedbackId: id,
      body,
      requestId: req.context.requestId,
    }),
    { statusCode: 201 },
  );
}

export async function getAdminFeedbackItemController(
  req: Request,
  res: Response,
) {
  const { menuItemId } =
    requireValidatedParams<AdminFeedbackMenuItemParams>(req);

  return sendSuccess(
    res,
    await getAdminFeedbackItemDetail(
      requireAuthorization(req),
      readRequestMarket(req),
      menuItemId,
    ),
  );
}

export async function hideAdminFeedbackController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminFeedbackIdParams>(req);

  return sendSuccess(
    res,
    await setAdminFeedbackHidden({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      feedbackId: id,
      hidden: true,
      requestId: req.context.requestId,
    }),
  );
}

export async function unhideAdminFeedbackController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminFeedbackIdParams>(req);

  return sendSuccess(
    res,
    await setAdminFeedbackHidden({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      feedbackId: id,
      hidden: false,
      requestId: req.context.requestId,
    }),
  );
}
