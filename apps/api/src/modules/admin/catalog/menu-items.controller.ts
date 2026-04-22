import type {
  AdminCreateMenuItemInput,
  AdminListMenuItemsQuery,
  AdminUpdateMenuItemInput,
  AdminUpdateMenuItemPriceInput,
  AdminUpdateMenuItemStatusInput,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  readRequestMarket,
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  createAdminMenuItem,
  deleteAdminMenuItem,
  listAdminMenuItems,
  updateAdminMenuItem,
  updateAdminMenuItemPrice,
  updateAdminMenuItemStatus,
} from "@/modules/admin/catalog/menu-items.service.js";

export async function listAdminMenuItemsController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<AdminListMenuItemsQuery>(req);

  return sendSuccess(
    res,
    await listAdminMenuItems(requireAuthorization(req), query),
  );
}

export async function createAdminMenuItemController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AdminCreateMenuItemInput>(req);

  return sendSuccess(
    res,
    await createAdminMenuItem(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
    { statusCode: 201 },
  );
}

export async function updateAdminMenuItemController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<{ id: string }>(req);
  const body = requireValidatedBody<AdminUpdateMenuItemInput>(req);

  return sendSuccess(
    res,
    await updateAdminMenuItem(requireAuthorization(req), id, body),
  );
}

export async function updateAdminMenuItemPriceController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<{ id: string }>(req);
  const body = requireValidatedBody<AdminUpdateMenuItemPriceInput>(req);

  return sendSuccess(
    res,
    await updateAdminMenuItemPrice(requireAuthorization(req), id, body),
  );
}

export async function updateAdminMenuItemStatusController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<{ id: string }>(req);
  const body = requireValidatedBody<AdminUpdateMenuItemStatusInput>(req);

  return sendSuccess(
    res,
    await updateAdminMenuItemStatus(requireAuthorization(req), id, body),
  );
}

export async function deleteAdminMenuItemController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<{ id: string }>(req);

  return sendSuccess(
    res,
    await deleteAdminMenuItem(requireAuthorization(req), id),
  );
}
