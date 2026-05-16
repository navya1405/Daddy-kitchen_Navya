import type { Request, Response } from "express";

import { readRequestMarket, requireValidatedParams } from "@/lib/request.js";
import { sendSuccess, setPublicCacheHeaders } from "@/lib/response.js";

import {
  getOutletMetadata,
  getOutletMetadataByCode,
  getOutletStatusByCode,
} from "./metadata.service";

const OUTLET_METADATA_CACHE_SECONDS = 10 * 60;
const OUTLET_METADATA_STALE_SECONDS = 10 * 60;

export async function getOutletController(req: Request, res: Response) {
  const data = await getOutletMetadata(readRequestMarket(req));
  setPublicCacheHeaders(res, {
    maxAgeSeconds: OUTLET_METADATA_CACHE_SECONDS,
    staleWhileRevalidateSeconds: OUTLET_METADATA_STALE_SECONDS,
  });

  return sendSuccess(res, data);
}

export async function getOutletByCodeController(req: Request, res: Response) {
  const { code } = requireValidatedParams<{ code: string }>(req);
  const data = await getOutletMetadataByCode(readRequestMarket(req), code);
  setPublicCacheHeaders(res, {
    maxAgeSeconds: OUTLET_METADATA_CACHE_SECONDS,
    staleWhileRevalidateSeconds: OUTLET_METADATA_STALE_SECONDS,
  });

  return sendSuccess(res, data);
}

export async function getOutletStatusController(req: Request, res: Response) {
  const { code } = requireValidatedParams<{ code: string }>(req);
  const data = await getOutletStatusByCode(readRequestMarket(req), code);
  setPublicCacheHeaders(res, {
    maxAgeSeconds: 60,
    staleWhileRevalidateSeconds: 5 * 60,
  });

  return sendSuccess(res, data);
}
