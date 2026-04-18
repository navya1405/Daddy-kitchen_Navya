import type { AdminUpdateKitchenStatusInput } from "@repo/shared";
import type { Request, Response } from "express";

import {
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  listAdminKitchens,
  updateAdminKitchenStatus,
} from "@/modules/admin/catalog/kitchens.service.js";

export async function listAdminKitchensController(
  req: Request,
  res: Response,
) {
  return sendSuccess(res, await listAdminKitchens(requireAuthorization(req)));
}

export async function updateAdminKitchenStatusController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<{ id: string }>(req);
  const body = requireValidatedBody<AdminUpdateKitchenStatusInput>(req);

  return sendSuccess(
    res,
    await updateAdminKitchenStatus(requireAuthorization(req), id, body),
  );
}
