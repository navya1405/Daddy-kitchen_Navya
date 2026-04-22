import type {
  AdminCreateCategoryInput,
  AdminUpdateCategoryInput,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  createAdminCategory,
  deleteAdminCategory,
  listAdminCategories,
  updateAdminCategory,
} from "@/modules/admin/catalog/categories.service.js";

export async function listAdminCategoriesController(
  req: Request,
  res: Response,
) {
  const { kitchenId } = requireValidatedParams<{ kitchenId: string }>(req);

  return sendSuccess(
    res,
    await listAdminCategories(requireAuthorization(req), kitchenId),
  );
}

export async function createAdminCategoryController(
  req: Request,
  res: Response,
) {
  const { kitchenId } = requireValidatedParams<{ kitchenId: string }>(req);
  const body = requireValidatedBody<AdminCreateCategoryInput>(req);

  return sendSuccess(
    res,
    await createAdminCategory(requireAuthorization(req), kitchenId, body),
    { statusCode: 201 },
  );
}

export async function updateAdminCategoryController(
  req: Request,
  res: Response,
) {
  const { kitchenId, categoryId } = requireValidatedParams<{
    kitchenId: string;
    categoryId: string;
  }>(req);
  const body = requireValidatedBody<AdminUpdateCategoryInput>(req);

  return sendSuccess(
    res,
    await updateAdminCategory(
      requireAuthorization(req),
      kitchenId,
      categoryId,
      body,
    ),
  );
}

export async function deleteAdminCategoryController(
  req: Request,
  res: Response,
) {
  const { kitchenId, categoryId } = requireValidatedParams<{
    kitchenId: string;
    categoryId: string;
  }>(req);

  return sendSuccess(
    res,
    await deleteAdminCategory(requireAuthorization(req), kitchenId, categoryId),
  );
}
