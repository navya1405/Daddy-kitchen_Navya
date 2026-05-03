import type {
  PublicServiceabilityRequest,
  PublicServiceabilityResultDto,
} from "@repo/shared";
import type { Request, Response } from "express";

import { readRequestMarket, requireValidatedBody } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";

import { resolveServiceability } from "./serviceability.service.js";

export async function resolveServiceabilityController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<PublicServiceabilityRequest>(req);

  return sendSuccess<PublicServiceabilityResultDto>(
    res,
    await resolveServiceability(readRequestMarket(req), body),
  );
}
