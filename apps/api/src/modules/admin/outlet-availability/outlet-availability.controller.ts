import type {
  AdminOutletAvailabilityDto,
  AdminUpdateOutletAvailabilityInput,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedBody,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  getAdminOutletAvailability,
  updateAdminOutletAvailability,
} from "./outlet-availability.service.js";

export async function getAdminOutletAvailabilityController(
  req: Request,
  res: Response,
) {
  return sendSuccess<AdminOutletAvailabilityDto>(
    res,
    await getAdminOutletAvailability(
      requireAuthorization(req),
      readRequestMarket(req),
    ),
  );
}
export async function updateAdminOutletAvailabilityController(
  req: Request,
  res: Response,
) {
  return sendSuccess<AdminOutletAvailabilityDto>(
    res,
    await updateAdminOutletAvailability(
      requireAuthorization(req),
      readRequestMarket(req),
      requireValidatedBody<AdminUpdateOutletAvailabilityInput>(req),
    ),
  );
}
