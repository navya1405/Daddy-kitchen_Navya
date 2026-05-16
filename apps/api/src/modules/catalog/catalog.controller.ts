import type {
  PublicCartValidateRequest,
  PublicCartValidationDto,
  PublicCatalogHomeDto,
  PublicCatalogHomeQuery,
  PublicCategoryDto,
  PublicHomepageBootstrapDto,
  PublicHomepageBootstrapQuery,
  PublicKitchenDto,
  PublicListCategoriesQuery,
  PublicListOutletCategoriesQuery,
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
import { sendSuccess, setPublicCacheHeaders } from "@/lib/response.js";

import {
  validatePublicCart,
  getPublicCatalogHome,
  getPublicHomepageBootstrap,
  getPublicMenuItem,
  listPublicCategories,
  listPublicCategoriesForOutlet,
  listPublicKitchens,
  listPublicMenuItems,
  listPublicPreOrderSlots,
} from "./catalog.service.js";

const CATALOG_CACHE_SECONDS = 60;
const CATALOG_STALE_SECONDS = 5 * 60;
const PRE_ORDER_SLOT_CACHE_SECONDS = 30;
const PRE_ORDER_SLOT_STALE_SECONDS = 60;

function setCatalogCacheHeaders(res: Response) {
  setPublicCacheHeaders(res, {
    maxAgeSeconds: CATALOG_CACHE_SECONDS,
    staleWhileRevalidateSeconds: CATALOG_STALE_SECONDS,
  });
}

export async function listPublicKitchensController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicListKitchensQuery>(req);
  const data = await listPublicKitchens(readRequestMarket(req), outletCode, query);
  setCatalogCacheHeaders(res);

  return sendSuccess<PublicKitchenDto[]>(res, data);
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
  const data = await getPublicCatalogHome(
    readRequestMarket(req),
    outletCode,
    query,
    {
      logger: req.requestLogger,
    },
  );
  setCatalogCacheHeaders(res);

  return sendSuccess<PublicCatalogHomeDto>(res, data);
}

export async function getPublicHomepageBootstrapController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<PublicHomepageBootstrapQuery>(req);
  const data = await getPublicHomepageBootstrap(readRequestMarket(req), query, {
    logger: req.requestLogger,
  });
  setCatalogCacheHeaders(res);

  return sendSuccess<PublicHomepageBootstrapDto>(res, data);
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
  const data = await listPublicCategories(
    readRequestMarket(req),
    outletCode,
    kitchenId,
    query,
  );
  setCatalogCacheHeaders(res);

  return sendSuccess<PublicCategoryDto[]>(res, data);
}

export async function listPublicOutletCategoriesController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicListOutletCategoriesQuery>(req);
  const { kitchenIds, ...modeQuery } = query;
  const data = await listPublicCategoriesForOutlet(
    readRequestMarket(req),
    outletCode,
    modeQuery,
    kitchenIds,
  );
  setCatalogCacheHeaders(res);

  return sendSuccess<PublicCategoryDto[]>(res, data);
}

export async function listPublicMenuItemsController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicListMenuItemsQuery>(req);
  const data = await listPublicMenuItems(
    readRequestMarket(req),
    outletCode,
    query,
  );
  setCatalogCacheHeaders(res);

  return sendSuccess<PublicMenuItemDto[]>(res, data);
}

export async function getPublicMenuItemController(req: Request, res: Response) {
  const params = requireValidatedParams<PublicMenuItemParams>(req);
  const data = await getPublicMenuItem(readRequestMarket(req), params);
  setCatalogCacheHeaders(res);

  return sendSuccess<PublicMenuItemDto>(res, data);
}

export async function listPublicPreOrderSlotsController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicListPreOrderSlotsQuery>(req);
  const data = await listPublicPreOrderSlots(
    readRequestMarket(req),
    outletCode,
    query,
  );
  setPublicCacheHeaders(res, {
    maxAgeSeconds: PRE_ORDER_SLOT_CACHE_SECONDS,
    staleWhileRevalidateSeconds: PRE_ORDER_SLOT_STALE_SECONDS,
  });

  return sendSuccess<PublicPreOrderSlotDto[]>(res, data);
}
