import type { Request, Response } from "express";

import { readRequestMarket, requireAuthorization } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  getAdminDashboardKitchenActivity,
  getAdminDashboardSummary,
} from "@/modules/admin/dashboard/dashboard.service.js";

export async function getAdminDashboardSummaryController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await getAdminDashboardSummary(
      requireAuthorization(req),
      readRequestMarket(req),
    ),
  );
}

export async function getAdminDashboardKitchenActivityController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await getAdminDashboardKitchenActivity(
      requireAuthorization(req),
      readRequestMarket(req),
    ),
  );
}
