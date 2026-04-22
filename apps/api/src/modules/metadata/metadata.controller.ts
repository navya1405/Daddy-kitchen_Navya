import type { Request, Response } from "express";

import { readRequestMarket } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import { getOutletMetadata } from "./metadata.service";

export async function getOutletController(req: Request, res: Response) {
  return sendSuccess(res, await getOutletMetadata(readRequestMarket(req)));
}
