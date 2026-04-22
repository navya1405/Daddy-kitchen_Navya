import type { Request, Response } from "express";

import { readRequestMarket, requireAuthorization } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import { getCurrentAccount } from "@/modules/account/account.service.js";

export function getCurrentAccountController(req: Request, res: Response) {
  return sendSuccess(res, getCurrentAccount(requireAuthorization(req), readRequestMarket(req)));
}
