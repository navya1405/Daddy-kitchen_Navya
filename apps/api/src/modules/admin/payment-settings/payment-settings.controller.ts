import type {
  AdminUpdateOutletPaymentSettingsInput,
  OutletPaymentSettings,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedBody,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  getAdminPaymentSettings,
  updateAdminPaymentSettings,
} from "@/modules/admin/payment-settings/payment-settings.service.js";

export async function getAdminPaymentSettingsController(
  req: Request,
  res: Response,
) {
  return sendSuccess<OutletPaymentSettings>(
    res,
    await getAdminPaymentSettings(
      requireAuthorization(req),
      readRequestMarket(req),
    ),
  );
}

export async function updateAdminPaymentSettingsController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AdminUpdateOutletPaymentSettingsInput>(req);

  return sendSuccess<OutletPaymentSettings>(
    res,
    await updateAdminPaymentSettings(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
  );
}
