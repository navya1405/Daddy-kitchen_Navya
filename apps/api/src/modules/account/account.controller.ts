import type {
  AccountOrderParams,
  AccountProfileUpdateRequest,
  AccountSavedAddressCreateRequest,
  AccountSavedAddressIdParams,
  AccountSavedAddressUpdateRequest,
  GiftCardPurchaseRequest,
} from "@repo/shared";
import type { Request, Response } from "express";

import { ValidationError } from "@/errors/validation-error.js";
import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  createGiftCardPurchase,
  getGiftCardDenominations,
} from "@/modules/gift-cards/gift-cards.service.js";
import {
  createSavedAddress,
  deleteSavedAddress,
  eraseCurrentAccount,
  getAccountOrder,
  getAccountProfile,
  getCurrentAccount,
  listAccountRefunds,
  listAccountGiftCards,
  listAccountGiftCardPurchases,
  listAccountOrders,
  listAccountPromoCodes,
  listSavedAddresses,
  updateAccountProfile,
  updateSavedAddress,
} from "@/modules/account/account.service.js";

export function getCurrentAccountController(req: Request, res: Response) {
  return sendSuccess(
    res,
    getCurrentAccount(requireAuthorization(req), readRequestMarket(req)),
  );
}

export async function eraseCurrentAccountController(
  req: Request,
  res: Response,
) {
  return sendSuccess(res, await eraseCurrentAccount(requireAuthorization(req)));
}

export async function listAccountOrdersController(req: Request, res: Response) {
  return sendSuccess(
    res,
    await listAccountOrders(requireAuthorization(req), readRequestMarket(req)),
  );
}

export async function listAccountRefundsController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await listAccountRefunds(requireAuthorization(req), readRequestMarket(req)),
  );
}

export async function getAccountOrderController(req: Request, res: Response) {
  const { publicId } = requireValidatedParams<AccountOrderParams>(req);

  return sendSuccess(
    res,
    await getAccountOrder(
      requireAuthorization(req),
      readRequestMarket(req),
      publicId,
    ),
  );
}

export async function listAccountPromoCodesController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await listAccountPromoCodes(
      requireAuthorization(req),
      readRequestMarket(req),
    ),
  );
}

export async function listAccountGiftCardsController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await listAccountGiftCards(
      requireAuthorization(req),
      readRequestMarket(req),
    ),
  );
}

export async function listAccountGiftCardPurchasesController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await listAccountGiftCardPurchases(
      requireAuthorization(req),
      readRequestMarket(req),
    ),
  );
}

export async function listAccountGiftCardDenominationsController(
  req: Request,
  res: Response,
) {
  return sendSuccess(res, await getGiftCardDenominations(req.context.market));
}

export async function createAccountGiftCardPurchaseController(
  req: Request,
  res: Response,
) {
  const idempotencyKey = req.header("Idempotency-Key")?.trim();

  if (!idempotencyKey) {
    throw new ValidationError("Idempotency-Key header is required.", [
      { path: "Idempotency-Key", message: "Header is required." },
    ]);
  }

  const body = requireValidatedBody<GiftCardPurchaseRequest>(req);

  return sendSuccess(
    res,
    await createGiftCardPurchase({
      authorization: requireAuthorization(req),
      market: req.context.market,
      body,
      idempotencyKey,
    }),
    { statusCode: 201 },
  );
}

export async function getAccountProfileController(req: Request, res: Response) {
  return sendSuccess(res, await getAccountProfile(requireAuthorization(req)));
}

export async function updateAccountProfileController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AccountProfileUpdateRequest>(req);

  return sendSuccess(
    res,
    await updateAccountProfile(requireAuthorization(req), body),
  );
}

export async function listSavedAddressesController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await listSavedAddresses(requireAuthorization(req), readRequestMarket(req)),
  );
}

export async function createSavedAddressController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AccountSavedAddressCreateRequest>(req);

  return sendSuccess(
    res,
    await createSavedAddress(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
    { statusCode: 201 },
  );
}

export async function updateSavedAddressController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AccountSavedAddressIdParams>(req);
  const body = requireValidatedBody<AccountSavedAddressUpdateRequest>(req);

  return sendSuccess(
    res,
    await updateSavedAddress(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
      body,
    ),
  );
}

export async function deleteSavedAddressController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<AccountSavedAddressIdParams>(req);

  return sendSuccess(
    res,
    await deleteSavedAddress(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
    ),
  );
}
