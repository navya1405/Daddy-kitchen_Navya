import type {
  SuperAdminAdminUserIdParams,
  SuperAdminCreateAdminUserInput,
  SuperAdminUpdateAdminUserInput,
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
  createSuperAdminAdminUser,
  deactivateSuperAdminAdminUser,
  listSuperAdminAdminUsers,
  updateSuperAdminAdminUser,
} from "@/modules/superadmin/admin-users/admin-users.service.js";

export async function listSuperAdminAdminUsersController(
  req: Request,
  res: Response,
) {
  return sendSuccess(res, {
    adminUsers: await listSuperAdminAdminUsers(readRequestMarket(req)),
  });
}

export async function createSuperAdminAdminUserController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<SuperAdminCreateAdminUserInput>(req);
  return sendSuccess(
    res,
    await createSuperAdminAdminUser({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      input: body,
      requestId: req.context.requestId,
    }),
    { statusCode: 201 },
  );
}

export async function updateSuperAdminAdminUserController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<SuperAdminAdminUserIdParams>(req);
  const body = requireValidatedBody<SuperAdminUpdateAdminUserInput>(req);
  return sendSuccess(
    res,
    await updateSuperAdminAdminUser({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      id,
      input: body,
      requestId: req.context.requestId,
    }),
  );
}

export async function deactivateSuperAdminAdminUserController(
  req: Request,
  res: Response,
) {
  const { id } = requireValidatedParams<SuperAdminAdminUserIdParams>(req);
  return sendSuccess(
    res,
    await deactivateSuperAdminAdminUser({
      authorization: requireAuthorization(req),
      market: readRequestMarket(req),
      id,
      requestId: req.context.requestId,
    }),
  );
}
