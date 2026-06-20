import type {
  AdminCreatePreOrderTemplateInput,
  AdminCreatePreOrderTemplateItemInput,
  AdminListPreOrderTemplatesQuery,
  AdminPreOrderTemplateIdParams,
  AdminPreOrderTemplateItemIdParams,
  AdminPublishPreOrderTemplateInput,
  AdminUpdatePreOrderTemplateInput,
  AdminUpdatePreOrderTemplateItemInput,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  requireAuthorization,
  requireValidatedBody,
  requireValidatedParams,
  requireValidatedQuery,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  createAdminPreOrderTemplate,
  createAdminPreOrderTemplateItem,
  deactivateAdminPreOrderTemplate,
  deactivateAdminPreOrderTemplateItem,
  listAdminPreOrderTemplates,
  publishAdminPreOrderTemplate,
  updateAdminPreOrderTemplate,
  updateAdminPreOrderTemplateItem,
} from "@/modules/admin/preorder/template.service.js";

export async function listAdminPreOrderTemplatesController(
  req: Request,
  res: Response,
) {
  const query = requireValidatedQuery<AdminListPreOrderTemplatesQuery>(req);
  return sendSuccess(
    res,
    await listAdminPreOrderTemplates(requireAuthorization(req), query),
  );
}

export async function createAdminPreOrderTemplateController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<AdminCreatePreOrderTemplateInput>(req);
  return sendSuccess(
    res,
    await createAdminPreOrderTemplate(requireAuthorization(req), body),
    { statusCode: 201 },
  );
}

export async function updateAdminPreOrderTemplateController(
  req: Request,
  res: Response,
) {
  const { templateId } =
    requireValidatedParams<AdminPreOrderTemplateIdParams>(req);
  const body = requireValidatedBody<AdminUpdatePreOrderTemplateInput>(req);
  return sendSuccess(
    res,
    await updateAdminPreOrderTemplate(
      requireAuthorization(req),
      templateId,
      body,
    ),
  );
}

export async function deactivateAdminPreOrderTemplateController(
  req: Request,
  res: Response,
) {
  const { templateId } =
    requireValidatedParams<AdminPreOrderTemplateIdParams>(req);
  return sendSuccess(
    res,
    await deactivateAdminPreOrderTemplate(requireAuthorization(req), templateId),
  );
}

export async function createAdminPreOrderTemplateItemController(
  req: Request,
  res: Response,
) {
  const { templateId } =
    requireValidatedParams<AdminPreOrderTemplateIdParams>(req);
  const body = requireValidatedBody<AdminCreatePreOrderTemplateItemInput>(req);
  return sendSuccess(
    res,
    await createAdminPreOrderTemplateItem(
      requireAuthorization(req),
      templateId,
      body,
    ),
    { statusCode: 201 },
  );
}

export async function updateAdminPreOrderTemplateItemController(
  req: Request,
  res: Response,
) {
  const { templateId, itemId } =
    requireValidatedParams<AdminPreOrderTemplateItemIdParams>(req);
  const body = requireValidatedBody<AdminUpdatePreOrderTemplateItemInput>(req);
  return sendSuccess(
    res,
    await updateAdminPreOrderTemplateItem(
      requireAuthorization(req),
      templateId,
      itemId,
      body,
    ),
  );
}

export async function deactivateAdminPreOrderTemplateItemController(
  req: Request,
  res: Response,
) {
  const { templateId, itemId } =
    requireValidatedParams<AdminPreOrderTemplateItemIdParams>(req);
  return sendSuccess(
    res,
    await deactivateAdminPreOrderTemplateItem(
      requireAuthorization(req),
      templateId,
      itemId,
    ),
  );
}

export async function publishAdminPreOrderTemplateController(
  req: Request,
  res: Response,
) {
  const { templateId } =
    requireValidatedParams<AdminPreOrderTemplateIdParams>(req);
  const body = requireValidatedBody<AdminPublishPreOrderTemplateInput>(req);
  return sendSuccess(
    res,
    await publishAdminPreOrderTemplate(
      requireAuthorization(req),
      templateId,
      body,
    ),
    { statusCode: 201 },
  );
}
