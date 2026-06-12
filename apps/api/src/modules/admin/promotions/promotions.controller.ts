import type {
  AdminCreatePromoCodeInput,
  AdminIssueComplimentaryGiftCardInput,
  AdminListGiftCardsQuery,
  AdminPromotionIdParams,
  AdminUpdatePromoCodeInput,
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
  createAdminPromoCode,
  deactivateAdminPromoCode,
  getAdminGiftCardDetail,
  issueComplimentaryGiftCard,
  listAdminGiftCards,
  listAdminPromoCodes,
  updateAdminPromoCode,
} from "@/modules/admin/promotions/promotions.service.js";

export async function listAdminPromoCodesController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await listAdminPromoCodes(
      requireAuthorization(req),
      readRequestMarket(req),
    ),
  );
}

export async function createAdminPromoCodeController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AdminCreatePromoCodeInput>(req);

  return sendSuccess(
    res,
    await createAdminPromoCode({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      input: body,
      requestId: req.context.requestId,
    }),
    { statusCode: 201 },
  );
}

export async function updateAdminPromoCodeController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPromotionIdParams>(req);
  const body = requireValidatedBody<AdminUpdatePromoCodeInput>(req);

  return sendSuccess(
    res,
    await updateAdminPromoCode({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      id,
      input: body,
      requestId: req.context.requestId,
    }),
  );
}

export async function deactivateAdminPromoCodeController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPromotionIdParams>(req);

  return sendSuccess(
    res,
    await deactivateAdminPromoCode({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      id,
      requestId: req.context.requestId,
    }),
  );
}

export async function listAdminGiftCardsController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<AdminListGiftCardsQuery>(req);

  return sendSuccess(
    res,
    await listAdminGiftCards({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      query,
    }),
  );
}

export async function getAdminGiftCardDetailController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPromotionIdParams>(req);

  return sendSuccess(
    res,
    await getAdminGiftCardDetail({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      id,
    }),
  );
}

export async function issueComplimentaryGiftCardController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AdminIssueComplimentaryGiftCardInput>(req);

  return sendSuccess(
    res,
    await issueComplimentaryGiftCard({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      input: body,
      requestId: req.context.requestId,
    }),
    { statusCode: 201 },
  );
}
