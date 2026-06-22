import type { Request, Response } from "express";

import { readRequestMarket } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import { getSuperAdminPlatformConfig } from "@/modules/superadmin/settings/settings.service.js";

export async function getSuperAdminPlatformConfigController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await getSuperAdminPlatformConfig(readRequestMarket(req)),
  );
}
