import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  confirmAdminMediaUploadController,
  createAdminPresignedUploadController,
} from "@/modules/admin/media/media.controller.js";
import {
  ConfirmUploadRequestSchema,
  PresignedUploadRequestSchema,
} from "@/modules/admin/media/media.schemas.js";

export const mediaRouter: ExpressRouter = Router();

mediaRouter.post(
  "/presigned-upload",
  validate({ body: PresignedUploadRequestSchema }),
  createAdminPresignedUploadController,
);

mediaRouter.post(
  "/confirm",
  validate({ body: ConfirmUploadRequestSchema }),
  confirmAdminMediaUploadController,
);
