import type {
  AdminCreatePreOrderSlotInput,
  AdminCreatePreOrderSlotItemInput,
  AdminListPreOrderSlotsQuery,
  AdminPreOrderDashboardQuery,
  AdminPreOrderSlotIdParams,
  AdminPreOrderSlotItemIdParams,
  AdminUpdatePreOrderSlotInput,
  AdminUpdatePreOrderSlotItemInput,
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
  createAdminPreOrderSlot,
  createAdminPreOrderSlotItem,
  deactivateAdminPreOrderSlot,
  deactivateAdminPreOrderSlotItem,
  getAdminPreOrderDashboard,
  listAdminPreOrderSlots,
  updateAdminPreOrderSlot,
  updateAdminPreOrderSlotItem,
} from "@/modules/admin/preorder/preorder.service.js";

export async function listAdminPreOrderSlotsController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<AdminListPreOrderSlotsQuery>(req);
  return sendSuccess(
    res,
    await listAdminPreOrderSlots(requireAuthorization(req), query),
  );
}

export async function getAdminPreOrderDashboardController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<AdminPreOrderDashboardQuery>(req);
  return sendSuccess(
    res,
    await getAdminPreOrderDashboard(
      requireAuthorization(req),
      readRequestMarket(req),
      query,
    ),
  );
}

export async function createAdminPreOrderSlotController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AdminCreatePreOrderSlotInput>(req);
  return sendSuccess(
    res,
    await createAdminPreOrderSlot(requireAuthorization(req), body),
    { statusCode: 201 },
  );
}

export async function updateAdminPreOrderSlotController(
  req: Request,
  res: Response,
) {
  const { slotId } = requireValidatedParams<AdminPreOrderSlotIdParams>(req);
  const body = requireValidatedBody<AdminUpdatePreOrderSlotInput>(req);
  return sendSuccess(
    res,
    await updateAdminPreOrderSlot(requireAuthorization(req), slotId, body),
  );
}

export async function deactivateAdminPreOrderSlotController(
  req: Request,
  res: Response,
) {
  const { slotId } = requireValidatedParams<AdminPreOrderSlotIdParams>(req);
  return sendSuccess(
    res,
    await deactivateAdminPreOrderSlot(requireAuthorization(req), slotId),
  );
}

export async function createAdminPreOrderSlotItemController(
  req: Request,
  res: Response,
) {
  const { slotId } = requireValidatedParams<AdminPreOrderSlotIdParams>(req);
  const body = requireValidatedBody<AdminCreatePreOrderSlotItemInput>(req);
  return sendSuccess(
    res,
    await createAdminPreOrderSlotItem(requireAuthorization(req), slotId, body),
    { statusCode: 201 },
  );
}

export async function updateAdminPreOrderSlotItemController(
  req: Request,
  res: Response,
) {
  const { slotId, itemId } =
    requireValidatedParams<AdminPreOrderSlotItemIdParams>(req);
  const body = requireValidatedBody<AdminUpdatePreOrderSlotItemInput>(req);
  return sendSuccess(
    res,
    await updateAdminPreOrderSlotItem(
      requireAuthorization(req),
      slotId,
      itemId,
      body,
    ),
  );
}

export async function deactivateAdminPreOrderSlotItemController(
  req: Request,
  res: Response,
) {
  const { slotId, itemId } =
    requireValidatedParams<AdminPreOrderSlotItemIdParams>(req);
  return sendSuccess(
    res,
    await deactivateAdminPreOrderSlotItem(
      requireAuthorization(req),
      slotId,
      itemId,
    ),
  );
}
