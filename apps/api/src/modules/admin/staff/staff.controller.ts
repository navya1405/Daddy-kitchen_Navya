import type {
  AdminCreateStaffRoleAssignmentInput,
  AdminUpdateStaffRoleAssignmentInput,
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
  createAdminStaffRoleAssignment,
  deactivateAdminStaffRoleAssignment,
  listAdminStaffRoleAssignments,
  listAdminStaffUsers,
  updateAdminStaffRoleAssignment,
} from "@/modules/admin/staff/staff.service.js";
import type {
  StaffRoleAssignmentIdParams,
  StaffUsersQuery,
} from "@/modules/admin/staff/staff.schemas.js";

export async function listAdminStaffUsersController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<StaffUsersQuery>(req);

  return sendSuccess(
    res,
    await listAdminStaffUsers({
      authorization: requireAuthorization(req),
      search: query.search,
    }),
  );
}

export async function listAdminStaffRoleAssignmentsController(
  req: Request,
  res: Response,
) {
  return sendSuccess(
    res,
    await listAdminStaffRoleAssignments({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
    }),
  );
}

export async function createAdminStaffRoleAssignmentController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AdminCreateStaffRoleAssignmentInput>(req);

  return sendSuccess(
    res,
    await createAdminStaffRoleAssignment({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      body,
    }),
    { statusCode: 201 },
  );
}

export async function updateAdminStaffRoleAssignmentController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<StaffRoleAssignmentIdParams>(req);
  const body = requireValidatedBody<AdminUpdateStaffRoleAssignmentInput>(req);

  return sendSuccess(
    res,
    await updateAdminStaffRoleAssignment({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      assignmentId: params.id,
      body,
    }),
  );
}

export async function deactivateAdminStaffRoleAssignmentController(
  req: Request,
  res: Response,
) {
  const params = requireValidatedParams<StaffRoleAssignmentIdParams>(req);

  return sendSuccess(
    res,
    await deactivateAdminStaffRoleAssignment({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      assignmentId: params.id,
    }),
  );
}
