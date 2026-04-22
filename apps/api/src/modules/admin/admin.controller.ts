import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  getAdminDashboard,
  getAdminPing,
} from "@/modules/admin/admin.service.js";

export function getAdminPingController(req: Request, res: Response) {
  return sendSuccess(
    res,
    getAdminPing(requireAuthorization(req), readRequestMarket(req)),
  );
}

export function getAdminDashboardController(req: Request, res: Response) {
  return sendSuccess(
    res,
    getAdminDashboard(requireAuthorization(req), readRequestMarket(req)),
  );
}
