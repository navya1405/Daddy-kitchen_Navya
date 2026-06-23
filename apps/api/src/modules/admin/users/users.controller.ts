import type { AdminUserSearchQuery } from "@repo/shared";
import type { Request, Response } from "express";

import { requireValidatedQuery } from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import { searchAdminUsers } from "@/modules/admin/users/users.service.js";

export async function searchAdminUsersController(req: Request, res: Response) {
  const query = requireValidatedQuery<AdminUserSearchQuery>(req);

  return sendSuccess(res, await searchAdminUsers(query));
}
