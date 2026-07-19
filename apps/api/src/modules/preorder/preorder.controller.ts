import type {
  PublicKitchenSlugParams,
  PublicMenuItemDto,
  PublicPreorderHomeDto,
  PublicPreorderHomeQuery,
  PublicPreorderKitchenMenuDto,
  PublicPreorderQuery,
  PublicPreorderSearchQuery,
  PublicUpcomingPreOrderSlotsDto,
  PublicUpcomingPreOrderSlotsQuery,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess, setPublicCacheHeaders } from "@/lib/response.js";
import {
  getPublicPreorderHome,
  getPublicPreorderKitchenMenu,
  listPublicUpcomingPreOrderSlots,
  searchPublicPreorderMenuItems,
} from "@/modules/catalog/catalog.service.js";

const PREORDER_CACHE_SECONDS = 5 * 60;
const PREORDER_STALE_SECONDS = 60 * 60;

function durationMs(startedAt: bigint) {
  return Number(
    (Number(process.hrtime.bigint() - startedAt) / 1_000_000).toFixed(2),
  );
}

function setPreorderCacheHeaders(res: Response, outletCode: string) {
  setPublicCacheHeaders(res, {
    maxAgeSeconds: PREORDER_CACHE_SECONDS,
    staleWhileRevalidateSeconds: PREORDER_STALE_SECONDS,
    tags: ["public-preorder", `public-preorder:${outletCode}`],
  });
}

export async function getPublicPreorderHomeController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicPreorderHomeQuery>(req);
  const startedAt = process.hrtime.bigint();
  const data = await getPublicPreorderHome(
    readRequestMarket(req),
    outletCode,
    query,
  );
  setPreorderCacheHeaders(res, outletCode);
  req.requestLogger.debug(
    {
      event: "preorder.home.total",
      durationMs: durationMs(startedAt),
      outletCode,
      date: query.date ?? null,
      slot: query.slot ?? null,
      kitchenCount: data.kitchens.length,
      slotCount: data.availableSlots.length,
    },
    "preorder.home.total",
  );

  return sendSuccess<PublicPreorderHomeDto>(res, data);
}

export async function listPublicUpcomingPreOrderSlotsController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicUpcomingPreOrderSlotsQuery>(req);
  const startedAt = process.hrtime.bigint();
  const data = await listPublicUpcomingPreOrderSlots(
    readRequestMarket(req),
    outletCode,
    query,
  );
  res.setHeader("Cache-Control", "no-store");
  res.vary("x-dk-market");
  req.requestLogger.debug(
    {
      event: "preorder.upcoming_slots.total",
      durationMs: durationMs(startedAt),
      outletCode,
      fromDate: query.fromDate ?? null,
      slotCount: data.slots.length,
    },
    "preorder.upcoming_slots.total",
  );

  return sendSuccess<PublicUpcomingPreOrderSlotsDto>(res, data);
}

export async function getPublicPreorderKitchenMenuController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<PublicKitchenSlugParams>(req);
  const query = requireValidatedQuery<PublicPreorderQuery>(req);
  const startedAt = process.hrtime.bigint();
  const data = await getPublicPreorderKitchenMenu(
    readRequestMarket(req),
    params,
    query,
  );
  setPreorderCacheHeaders(res, params.outletCode);
  req.requestLogger.debug(
    {
      event: "preorder.kitchen_menu.total",
      durationMs: durationMs(startedAt),
      outletCode: params.outletCode,
      kitchenSlug: params.kitchenSlug,
      date: query.date,
      slot: query.slot ?? null,
      categoryCount: data.categories.length,
      itemCount: data.menuItems.length,
      slotCount: data.eligibleSlots.length,
    },
    "preorder.kitchen_menu.total",
  );

  return sendSuccess<PublicPreorderKitchenMenuDto>(res, data);
}

export async function searchPublicPreorderMenuItemsController(
  req: Request,
  res: Response,
) {
  const { outletCode } = requireValidatedParams<{ outletCode: string }>(req);
  const query = requireValidatedQuery<PublicPreorderSearchQuery>(req);
  const startedAt = process.hrtime.bigint();
  const data = await searchPublicPreorderMenuItems(
    readRequestMarket(req),
    outletCode,
    query,
  );
  setPreorderCacheHeaders(res, outletCode);
  req.requestLogger.debug(
    {
      event: "preorder.search.total",
      durationMs: durationMs(startedAt),
      outletCode,
      date: query.date,
      slot: query.slot ?? null,
      itemCount: data.length,
    },
    "preorder.search.total",
  );

  return sendSuccess<PublicMenuItemDto[]>(res, data);
}
