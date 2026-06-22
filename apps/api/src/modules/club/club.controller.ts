import type { Request, Response } from "express";

import { readRequestMarket } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import { listClubOffers } from "@/modules/club/club.service.js";

export async function listClubOffersController(req: Request, res: Response) {
  return sendSuccess(
    res,
    await listClubOffers(readRequestMarket(req), req.authorization ?? null),
  );
}
