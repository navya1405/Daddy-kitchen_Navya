import type {
  PublicCartValidateRequest,
  PublicCartValidationDto,
  PublicCatalogHomeDto,
  PublicCatalogHomeQuery,
  PublicHomepageBootstrapDto,
  PublicHomepageBootstrapQuery,
  PublicKitchenMenuDto,
  PublicKitchenSlugParams,
  PublicListMenuItemsQuery,
  PublicMenuItemDto,
  PublicMenuItemParams,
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
  getPublicKitchenMenu,
  getPublicMenuItem,
  listPublicMenuItems,
} from "./catalog.service.js";

const CATALOG_CACHE_SECONDS = 5 * 60;
const CATALOG_STALE_SECONDS = 60 * 60;
function durationMs(startedAt: bigint) {
  return Number(
    (Number(process.hrtime.bigint() - startedAt) / 1_000_000).toFixed(2),
  );
}

export function publicCatalogCacheTags(outletCode?: string) {
  return [
    "public-catalog",
    ...(outletCode ? [`public-catalog:${outletCode}`] : []),
  ];
}

export function setCatalogCacheHeaders(res: Response, outletCode?: string) {
  setPublicCacheHeaders(res, {
    maxAgeSeconds: CATALOG_CACHE_SECONDS,
    staleWhileRevalidateSeconds: CATALOG_STALE_SECONDS,
    tags: publicCatalogCacheTags(outletCode),
  });
}

export async function validatePublicCartController(
  req: Request,
  res: Response,
) {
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
  setCatalogCacheHeaders(res, outletCode);

  return sendSuccess<PublicCatalogHomeDto>(res, data);
}

export async function getPublicKitchenMenuController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<PublicKitchenSlugParams>(req);
  const query = requireValidatedQuery<PublicCatalogHomeQuery>(req);
  const startedAt = process.hrtime.bigint();
  const data = await getPublicKitchenMenu(
    readRequestMarket(req),
    params,
    query,
  );
  setCatalogCacheHeaders(res, params.outletCode);
  req.requestLogger.debug(
    {
      event: "catalog.kitchen_menu.total",
      durationMs: durationMs(startedAt),
      outletCode: params.outletCode,
      kitchenSlug: params.kitchenSlug,
      categoryCount: data.categories.length,
      itemCount: data.menuItems.length,
      orderTiming: query.orderTiming,
      fulfillmentType: query.fulfillmentType ?? null,
    },
    "catalog.kitchen_menu.total",
  );

  return sendSuccess<PublicKitchenMenuDto>(res, data);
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

export async function searchPublicMenuItemsController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<
    PublicListMenuItemsQuery & { q?: string }
  >(req);
  const startedAt = process.hrtime.bigint();
  const data = await listPublicMenuItems(readRequestMarket(req), outletCode, {
    ...query,
    search: query.search ?? query.q,
  });
  setCatalogCacheHeaders(res, outletCode);
  req.requestLogger.debug(
    {
      event: "catalog.search.total",
      durationMs: durationMs(startedAt),
      outletCode,
      mode: query.fulfillmentType ?? null,
      orderTiming: query.orderTiming,
      itemCount: data.length,
    },
    "catalog.search.total",
  );

  return sendSuccess<PublicMenuItemDto[]>(res, data);
}

export async function getPublicMenuItemController(req: Request, res: Response) {
  const params = requireValidatedParams<PublicMenuItemParams>(req);
  const data = await getPublicMenuItem(readRequestMarket(req), params);
  setCatalogCacheHeaders(res, params.outletCode);

  return sendSuccess<PublicMenuItemDto>(res, data);
}
