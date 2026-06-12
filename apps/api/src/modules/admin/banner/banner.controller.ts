import type {
  AdminBannerIdParams,
  AdminCreateBannerInput,
  AdminUpdateBannerInput,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
  readRequestMarket,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  createAdminBanner,
  deleteAdminBanner,
  listAdminBanners,
  updateAdminBanner,
} from "@/modules/admin/banner/banner.service.js";

export async function listAdminBannersController(req: Request, res: Response) {
  return sendSuccess(
    res,
    await listAdminBanners(requireAuthorization(req), readRequestMarket(req)),
  );
}

export async function createAdminBannerController(req: Request, res: Response) {
  const body = requireValidatedBody<AdminCreateBannerInput>(req);

  return sendSuccess(
    res,
    await createAdminBanner(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
    { statusCode: 201 },
  );
}

export async function updateAdminBannerController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminBannerIdParams>(req);
  const body = requireValidatedBody<AdminUpdateBannerInput>(req);

  return sendSuccess(
    res,
    await updateAdminBanner(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
      body,
    ),
  );
}

export async function deleteAdminBannerController(req: Request, res: Response) {
  const { id } = requireValidatedParams<AdminBannerIdParams>(req);

  return sendSuccess(
    res,
    await deleteAdminBanner(
      requireAuthorization(req),
      readRequestMarket(req),
      id,
    ),
  );
}
