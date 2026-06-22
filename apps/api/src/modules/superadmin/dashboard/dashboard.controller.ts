import type { Request, Response } from "express";

import { readRequestMarket } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  getSuperAdminDashboardAlerts,
  getSuperAdminDashboardKpis,
  getSuperAdminDashboardRevenueTrend,
  getSuperAdminDashboardTopLocations,
} from "@/modules/superadmin/dashboard/dashboard.service.js";

export async function getSuperAdminDashboardKpisController(
  req: Request,
  res: Response,
) {
  return sendSuccess(res, await getSuperAdminDashboardKpis(readRequestMarket(req)));
}

export async function getSuperAdminDashboardTopLocationsController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await getSuperAdminDashboardTopLocations(readRequestMarket(req)),
  );
}

export async function getSuperAdminDashboardAlertsController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await getSuperAdminDashboardAlerts(readRequestMarket(req)),
  );
}

export async function getSuperAdminDashboardRevenueTrendController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await getSuperAdminDashboardRevenueTrend(readRequestMarket(req)),
  );
}
