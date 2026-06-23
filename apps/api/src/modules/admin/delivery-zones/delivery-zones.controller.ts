import type {
  AdminBulkCreatePostalDeliveryZonesInput,
  AdminCreateDeliveryZoneInput,
  AdminUpdateDeliveryZoneInput,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  bulkCreatePostalDeliveryZones,
  createAdminDeliveryZone,
  deleteAdminDeliveryZone,
  listAdminDeliveryZones,
  updateAdminDeliveryZone,
} from "@/modules/admin/delivery-zones/delivery-zones.service.js";

export async function listAdminDeliveryZonesController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await listAdminDeliveryZones(requireAuthorization(req), readRequestMarket(req)),
  );
}

export async function createAdminDeliveryZoneController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AdminCreateDeliveryZoneInput>(req);
  return sendSuccess(
    res,
    await createAdminDeliveryZone(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
    { statusCode: 201 },
  );
}

export async function bulkCreatePostalDeliveryZonesController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AdminBulkCreatePostalDeliveryZonesInput>(req);
  return sendSuccess(
    res,
    await bulkCreatePostalDeliveryZones(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
    { statusCode: 201 },
  );
}

export async function updateAdminDeliveryZoneController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<{ id: string }>(req);
  const body = requireValidatedBody<AdminUpdateDeliveryZoneInput>(req);
  return sendSuccess(
    res,
    await updateAdminDeliveryZone(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
      body,
    ),
  );
}

export async function deleteAdminDeliveryZoneController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<{ id: string }>(req);
  return sendSuccess(
    res,
    await deleteAdminDeliveryZone(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
    ),
  );
}
