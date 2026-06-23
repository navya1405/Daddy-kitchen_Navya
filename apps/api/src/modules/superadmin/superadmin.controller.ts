import type {
  AdminCreateOutletInput,
  AdminGrantOutletAccessInput,
  AdminUpdateOutletInput,
  AdminUserSearchQuery,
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
  createOutlet,
  deleteOutlet,
  getSuperAdminDashboard,
  getSuperAdminPing,
  grantOutletAdminAccess,
  listOutlets,
  listUsers,
  searchUsers,
  updateOutlet,
} from "@/modules/superadmin/superadmin.service.js";
import type { OutletIdParams } from "@/modules/superadmin/superadmin.schemas.js";

export function getSuperAdminPingController(req: Request, res: Response) {
  return sendSuccess(
    res,
    getSuperAdminPing(requireAuthorization(req), readRequestMarket(req)),
  );
}

export function getSuperAdminDashboardController(req: Request, res: Response) {
  return sendSuccess(
    res,
    getSuperAdminDashboard(requireAuthorization(req), readRequestMarket(req)),
  );
}

export async function listOutletsController(req: Request, res: Response) {
  return sendSuccess(res, await listOutlets(readRequestMarket(req)));
}

export async function createOutletController(req: Request, res: Response) {
  const input = requireValidatedBody<AdminCreateOutletInput>(req);

  return sendSuccess(res, await createOutlet(readRequestMarket(req), input), {
    statusCode: 201,
  });
}

export async function updateOutletController(req: Request, res: Response) {
  const input = requireValidatedBody<AdminUpdateOutletInput>(req);
  const params = requireValidatedParams<OutletIdParams>(req);

  return sendSuccess(
    res,
    await updateOutlet(readRequestMarket(req), params.id, input),
  );
}

export async function deleteOutletController(req: Request, res: Response) {
  const params = requireValidatedParams<OutletIdParams>(req);

  return sendSuccess(
    res,
    await deleteOutlet(readRequestMarket(req), params.id),
  );
}

export async function grantOutletAdminAccessController(
  req: Request,
  res: Response,
) {
  const input = requireValidatedBody<AdminGrantOutletAccessInput>(req);
  const params = requireValidatedParams<OutletIdParams>(req);

  return sendSuccess(
    res,
    await grantOutletAdminAccess(readRequestMarket(req), params.id, input),
  );
}

export async function listUsersController(_req: Request, res: Response) {
  return sendSuccess(res, await listUsers());
}

export async function searchUsersController(req: Request, res: Response) {
  const query = requireValidatedQuery<AdminUserSearchQuery>(req);

  return sendSuccess(res, await searchUsers(query));
}
