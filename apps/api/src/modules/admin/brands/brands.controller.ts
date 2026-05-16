import type { AdminBrandIdParams, AdminUpdateBrandInput } from "@repo/shared";
import type { Request, Response } from "express";

import {
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
  readRequestMarket,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  listAdminBrands,
  updateAdminBrand,
} from "@/modules/admin/brands/brands.service.js";

export async function listAdminBrandsController(req: Request, res: Response) {
  return sendSuccess(
    res,
    await listAdminBrands(requireAuthorization(req), readRequestMarket(req)),
  );
}

export async function updateAdminBrandController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminBrandIdParams>(req);
  const body = requireValidatedBody<AdminUpdateBrandInput>(req);

  return sendSuccess(
    res,
    await updateAdminBrand(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
      body,
    ),
  );
}
