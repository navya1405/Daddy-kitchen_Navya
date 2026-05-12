import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";
import {
  confirmAdminMediaUploadController,
  createAdminPresignedUploadController,
  deleteAdminMediaAssetByUrlController,
  deleteAdminMediaAssetController,
  getAdminMediaDownloadController,
} from "@/modules/admin/media/media.controller.js";
import {
  ConfirmUploadRequestSchema,
  DeleteMediaByUrlRequestSchema,
  MediaDownloadQuerySchema,
  PresignedUploadRequestSchema,
  mediaAssetIdParamsSchema,
} from "@/modules/admin/media/media.schemas.js";

export const mediaRouter: ExpressRouter = Router();

/**
 * @openapi
 * /admin/media/presigned-upload:
 *   post:
 *     tags: [Admin Media]
 *     summary: Create presigned upload
 *     security:
 *       - BrowserSession: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PresignedUploadRequest'
 *     responses:
 *       201:
 *         description: Presigned upload details.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PresignedUploadResponse'
 */
mediaRouter.post(
  "/presigned-upload",
  validate({ body: PresignedUploadRequestSchema }),
  createAdminPresignedUploadController,
);

/**
 * @openapi
 * /admin/media/confirm:
 *   post:
 *     tags: [Admin Media]
 *     summary: Confirm uploaded media
 *     security:
 *       - BrowserSession: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ConfirmUploadRequest'
 *     responses:
 *       200:
 *         description: Media asset confirmed.
 */
mediaRouter.post(
  "/confirm",
  validate({ body: ConfirmUploadRequestSchema }),
  confirmAdminMediaUploadController,
);

mediaRouter.delete(
  "/by-url",
  validate({ body: DeleteMediaByUrlRequestSchema }),
  deleteAdminMediaAssetByUrlController,
);

/**
 * @openapi
 * /admin/media/{id}:
 *   delete:
 *     tags: [Admin Media]
 *     summary: Delete media asset
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/MediaAssetIdParam'
 *     responses:
 *       200:
 *         description: Media asset deleted.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessFlagResponse'
 */
mediaRouter.delete(
  "/:id",
  validate({ params: mediaAssetIdParamsSchema }),
  deleteAdminMediaAssetController,
);

/**
 * @openapi
 * /admin/media/download:
 *   get:
 *     tags: [Admin Media]
 *     summary: Create signed download URL
 *     security:
 *       - BrowserSession: []
 *     parameters:
 *       - $ref: '#/components/parameters/MediaKeyQuery'
 *     responses:
 *       200:
 *         description: Signed download URL.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MediaDownloadResponse'
 */
mediaRouter.get(
  "/download",
  validate({ query: MediaDownloadQuerySchema }),
  getAdminMediaDownloadController,
);
