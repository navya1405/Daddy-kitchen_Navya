import type {
  PublicCartValidateRequest,
  PublicCartValidationDto,
  PublicCatalogHomeDto,
  PublicCatalogHomeQuery,
  PublicCategoryDto,
  PublicKitchenDto,
  PublicListCategoriesQuery,
  PublicListKitchensQuery,
  PublicListMenuItemsQuery,
  PublicListPreOrderSlotsQuery,
  PublicMenuItemDto,
  PublicMenuItemParams,
  PublicPreOrderSlotDto,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireValidatedBody,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import {
  validatePublicCart,
  getPublicCatalogHome,
  getPublicMenuItem,
  listPublicCategories,
  listPublicKitchens,
  listPublicMenuItems,
  listPublicPreOrderSlots,
} from "./catalog.service.js";

export async function listPublicKitchensController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicListKitchensQuery>(req);

  return sendSuccess<PublicKitchenDto[]>(
    res,
    await listPublicKitchens(readRequestMarket(req), outletCode, query),
  );
}

export async function validatePublicCartController(req: Request, res: Response) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const body = requireValidatedBody<PublicCartValidateRequest>(req);

  return sendSuccess<PublicCartValidationDto>(
    res,
    await validatePublicCart(readRequestMarket(req), outletCode, body),
  );
}

export async function getPublicCatalogHomeController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicCatalogHomeQuery>(req);

  return sendSuccess<PublicCatalogHomeDto>(
    res,
    await getPublicCatalogHome(readRequestMarket(req), outletCode, query),
  );
}

export async function listPublicCategoriesController(
  req: Request,
  res: Response,
) {
  const { outletCode, kitchenId } = requireValidatedParams<{
    outletCode: string;
    kitchenId: string;
  }>(req);
  const query = requireValidatedQuery<PublicListCategoriesQuery>(req);

  return sendSuccess<PublicCategoryDto[]>(
    res,
    await listPublicCategories(
      readRequestMarket(req),
      outletCode,
      kitchenId,
      query,
    ),
  );
}

export async function listPublicMenuItemsController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicListMenuItemsQuery>(req);

  return sendSuccess<PublicMenuItemDto[]>(
    res,
    await listPublicMenuItems(readRequestMarket(req), outletCode, query),
  );
}

export async function getPublicMenuItemController(req: Request, res: Response) {
  const params = requireValidatedParams<PublicMenuItemParams>(req);

  return sendSuccess<PublicMenuItemDto>(
    res,
    await getPublicMenuItem(readRequestMarket(req), params),
  );
}

export async function listPublicPreOrderSlotsController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicListPreOrderSlotsQuery>(req);

  return sendSuccess<PublicPreOrderSlotDto[]>(
    res,
    await listPublicPreOrderSlots(readRequestMarket(req), outletCode, query),
  );
}
