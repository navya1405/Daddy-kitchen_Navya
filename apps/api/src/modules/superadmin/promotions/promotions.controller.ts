import type {
  AdminPromotionIdParams,
  AdminUpdatePromoCodeInput,
  SuperAdminCreatePromoCodeInput,
  SuperAdminGiftCardsQuery,
  SuperAdminIssueComplimentaryGiftCardInput,
  SuperAdminPromotionsQuery,
  SuperAdminUpdateGiftCardDenominationConfigInput,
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
  createSuperAdminPromoCode,
  deactivateSuperAdminPromoCode,
  getSuperAdminGiftCardDetail,
  getSuperAdminGiftCardReports,
  getSuperAdminPromoCodeDetail,
  getSuperAdminPromoReports,
  getSuperAdminPromotionsOverview,
  issueSuperAdminComplimentaryGiftCard,
  listSuperAdminGiftCardDenominationConfigs,
  listSuperAdminGiftCards,
  listSuperAdminPromoCodes,
  updateSuperAdminGiftCardDenominationConfig,
  updateSuperAdminPromoCode,
} from "@/modules/superadmin/promotions/promotions.service.js";

export async function getSuperAdminPromotionsOverviewController(
  req: Request,
  res: Response,
) {
  requireValidatedQuery<SuperAdminPromotionsQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminPromotionsOverview(readRequestMarket(req)),
  );
}

export async function listSuperAdminPromoCodesController(
  req: Request,
  res: Response,
) {
  requireValidatedQuery<SuperAdminPromotionsQuery>(req);
  return sendSuccess(
    res,
    await listSuperAdminPromoCodes(readRequestMarket(req)),
  );
}

export async function getSuperAdminPromoCodeDetailController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPromotionIdParams>(req);
  return sendSuccess(
    res,
    await getSuperAdminPromoCodeDetail(readRequestMarket(req), id),
  );
}

export async function createSuperAdminPromoCodeController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<SuperAdminCreatePromoCodeInput>(req);
  return sendSuccess(
    res,
    await createSuperAdminPromoCode({
      authorization: requireAuthorization(req),
      requestMarket: readRequestMarket(req),
      input: body,
      requestId: req.context.requestId,
    }),
    { statusCode: 201 },
  );
}

export async function updateSuperAdminPromoCodeController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPromotionIdParams>(req);
  const body = requireValidatedBody<AdminUpdatePromoCodeInput>(req);
  return sendSuccess(
    res,
    await updateSuperAdminPromoCode({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      id,
      input: body,
      requestId: req.context.requestId,
    }),
  );
}

export async function deactivateSuperAdminPromoCodeController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPromotionIdParams>(req);
  return sendSuccess(
    res,
    await deactivateSuperAdminPromoCode({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      id,
      requestId: req.context.requestId,
    }),
  );
}

export async function listSuperAdminGiftCardsController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminGiftCardsQuery>(req);
  return sendSuccess(
    res,
    await listSuperAdminGiftCards(readRequestMarket(req), query),
  );
}

export async function getSuperAdminGiftCardDetailController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPromotionIdParams>(req);
  return sendSuccess(
    res,
    await getSuperAdminGiftCardDetail(readRequestMarket(req), id),
  );
}

export async function getSuperAdminPromoReportsController(
  req: Request,
  res: Response,
) {
  requireValidatedQuery<SuperAdminPromotionsQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminPromoReports(readRequestMarket(req)),
  );
}

export async function getSuperAdminGiftCardReportsController(
  req: Request,
  res: Response,
) {
  requireValidatedQuery<SuperAdminPromotionsQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminGiftCardReports(readRequestMarket(req)),
  );
}

export async function listSuperAdminGiftCardDenominationConfigsController(
  req: Request,
  res: Response,
) {
  requireValidatedQuery<SuperAdminPromotionsQuery>(req);
  return sendSuccess(
    res,
    await listSuperAdminGiftCardDenominationConfigs(readRequestMarket(req)),
  );
}

export async function updateSuperAdminGiftCardDenominationConfigController(
  req: Request,
  res: Response,
) {
  const body =
    requireValidatedBody<SuperAdminUpdateGiftCardDenominationConfigInput>(req);
  return sendSuccess(
    res,
    await updateSuperAdminGiftCardDenominationConfig({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      input: body,
      requestId: req.context.requestId,
    }),
  );
}

export async function issueSuperAdminComplimentaryGiftCardController(
  req: Request,
  res: Response,
) {
  const body =
    requireValidatedBody<SuperAdminIssueComplimentaryGiftCardInput>(req);
  return sendSuccess(
    res,
    await issueSuperAdminComplimentaryGiftCard({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      input: body,
      requestId: req.context.requestId,
    }),
    { statusCode: 201 },
  );
}
