import type { Request, Response } from "express";

import { readRequestMarket } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import { requireValidatedParams } from "@/lib/request.js";

import { getOutletMetadata, getOutletMetadataByCode } from "./metadata.service";

export async function getOutletController(req: Request, res: Response) {
  return sendSuccess(res, await getOutletMetadata(readRequestMarket(req)));
}

export async function getOutletByCodeController(req: Request, res: Response) {
  const { code } = requireValidatedParams<{ code: string }>(req);

  return sendSuccess(
    res,
    await getOutletMetadataByCode(readRequestMarket(req), code),
  );
}
