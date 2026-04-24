import type {
  ConfirmUploadRequest,
  PresignedUploadRequest,
} from "@repo/shared";
import type { Request, Response } from "express";

import {
  requireAuthorization,
  requireValidatedBody,
  readRequestMarket,
} from "@/lib/request.js";
import { sendSuccess } from "@/lib/response.js";
import {
  confirmAdminMediaUpload,
  createAdminPresignedUpload,
} from "@/modules/admin/media/media.service.js";

export async function createAdminPresignedUploadController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<PresignedUploadRequest>(req);

  return sendSuccess(
    res,
    await createAdminPresignedUpload(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
    { statusCode: 201 },
  );
}

export async function confirmAdminMediaUploadController(
  req: Request,
  res: Response,
) {
  const body = requireValidatedBody<ConfirmUploadRequest>(req);

  return sendSuccess(
    res,
    await confirmAdminMediaUpload(
      requireAuthorization(req),
      readRequestMarket(req),
      body,
    ),
  );
}
