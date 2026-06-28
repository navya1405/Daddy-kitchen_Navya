import type {
  AdminCreateOfferInput,
  AdminOfferIdParams,
  AdminUpdateOfferInput,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
  readRequestMarket,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  createAdminOffer,
  deleteAdminOffer,
  listAdminOffers,
  updateAdminOffer,
} from "@/modules/admin/offer/offer.service.js";

export async function listAdminOffersController(req: Request, res: Response) {
  return sendSuccess(
    res,
    await listAdminOffers(requireAuthorization(req), readRequestMarket(req)),
  );
}

export async function createAdminOfferController(req: Request, res: Response) {
  const body = requireValidatedBody<AdminCreateOfferInput>(req);

  return sendSuccess(
    res,
    await createAdminOffer(requireAuthorization(req), readRequestMarket(req), body),
    { statusCode: 201 },
  );
}

export async function updateAdminOfferController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminOfferIdParams>(req);
  const body = requireValidatedBody<AdminUpdateOfferInput>(req);

  return sendSuccess(
    res,
    await updateAdminOffer(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
      body,
    ),
  );
}

export async function deleteAdminOfferController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminOfferIdParams>(req);

  return sendSuccess(
    res,
    await deleteAdminOffer(requireAuthorization(req), readRequestMarket(req), id),
  );
}
