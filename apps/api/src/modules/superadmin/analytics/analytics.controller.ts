import type {
  SuperAdminAnalyticsExportQuery,
  SuperAdminAnalyticsQuery,
  SuperAdminAnalyticsStoreParams,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  exportSuperAdminAnalyticsStoreCsv,
  getSuperAdminAnalyticsBrandPerformance,
  getSuperAdminAnalyticsKpis,
  getSuperAdminAnalyticsOrdersByKitchen,
  getSuperAdminAnalyticsRevenueByRestaurant,
  getSuperAdminAnalyticsStoreCards,
  getSuperAdminAnalyticsStoreDetail,
} from "@/modules/superadmin/analytics/analytics.service.js";

export async function getSuperAdminAnalyticsKpisController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminAnalyticsQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminAnalyticsKpis(readRequestMarket(req), query),
  );
}

export async function getSuperAdminAnalyticsRevenueByRestaurantController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminAnalyticsQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminAnalyticsRevenueByRestaurant(
      readRequestMarket(req),
      query,
    ),
  );
}

export async function getSuperAdminAnalyticsOrdersByKitchenController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminAnalyticsQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminAnalyticsOrdersByKitchen(readRequestMarket(req), query),
  );
}

export async function getSuperAdminAnalyticsBrandPerformanceController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminAnalyticsQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminAnalyticsBrandPerformance(readRequestMarket(req), query),
  );
}

export async function getSuperAdminAnalyticsStoreCardsController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<SuperAdminAnalyticsQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminAnalyticsStoreCards(readRequestMarket(req), query),
  );
}

export async function getSuperAdminAnalyticsStoreDetailController(
  req: Request,
  res: Response,
) {
  const { outletId } =
    requireValidatedParams<SuperAdminAnalyticsStoreParams>(req);
  const query = requireValidatedQuery<SuperAdminAnalyticsQuery>(req);
  return sendSuccess(
    res,
    await getSuperAdminAnalyticsStoreDetail(
      readRequestMarket(req),
      outletId,
      query,
    ),
  );
}

export async function exportSuperAdminAnalyticsStoreController(
  req: Request,
  res: Response,
) {
  const { outletId } =
    requireValidatedParams<SuperAdminAnalyticsStoreParams>(req);
  const query = requireValidatedQuery<SuperAdminAnalyticsExportQuery>(req);
  const csv = await exportSuperAdminAnalyticsStoreCsv(
    readRequestMarket(req),
    outletId,
    query,
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="store-${outletId}-analytics.csv"`,
  );
  return res.status(200).send(csv);
}
