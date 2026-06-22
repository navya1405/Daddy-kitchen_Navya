import type {
  AdminPromotionIdParams,
  AdminUpdatePromoCodeInput,
  SuperAdminCreatePromoCodeInput,
  SuperAdminPromotionsQuery,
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
  createSuperAdminClubOffer,
  deactivateSuperAdminClubOffer,
  listSuperAdminClubOffers,
  updateSuperAdminClubOffer,
} from "@/modules/superadmin/club/club.service.js";

export async function listSuperAdminClubOffersController(
  req: Request,
  res: Response,
) {
  requireValidatedQuery<SuperAdminPromotionsQuery>(req);
  return sendSuccess(
    res,
    await listSuperAdminClubOffers(readRequestMarket(req)),
  );
}

export async function createSuperAdminClubOfferController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<SuperAdminCreatePromoCodeInput>(req);
  return sendSuccess(
    res,
    await createSuperAdminClubOffer({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      input: body,
      requestId: req.context.requestId,
    }),
    { statusCode: 201 },
  );
}

export async function updateSuperAdminClubOfferController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPromotionIdParams>(req);
  const body = requireValidatedBody<AdminUpdatePromoCodeInput>(req);
  return sendSuccess(
    res,
    await updateSuperAdminClubOffer({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      id,
      input: body,
      requestId: req.context.requestId,
    }),
  );
}

export async function deactivateSuperAdminClubOfferController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AdminPromotionIdParams>(req);
  return sendSuccess(
    res,
    await deactivateSuperAdminClubOffer({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      id,
      requestId: req.context.requestId,
    }),
  );
}
