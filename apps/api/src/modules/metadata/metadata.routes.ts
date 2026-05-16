import { Router, type Router as ExpressRouter } from "express";

import { publicOutletLookupParamsSchema } from "@repo/shared";

import { validate } from "@/middleware/validate.js";

import {
  getOutletByCodeController,
  getOutletController,
  getOutletStatusController,
} from "./metadata.controller";

export const metadataRouter: ExpressRouter = Router();

/**
 * @openapi
 * /metadata/outlets:
 *   get:
 *     tags: [Metadata]
 *     summary: List public outlet metadata
 *     responses:
 *       200:
 *         description: Outlet metadata list.
 */
metadataRouter.get("/outlets", getOutletController);

metadataRouter.get(
  "/outlets/:code/status",
  validate({ params: publicOutletLookupParamsSchema }),
  getOutletStatusController,
);

/**
 * @openapi
 * /metadata/outlets/{code}:
 *   get:
 *     tags: [Metadata]
 *     summary: Get public outlet metadata
 *     parameters:
 *       - name: code
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Outlet metadata.
 */
metadataRouter.get(
  "/outlets/:code",
  validate({ params: publicOutletLookupParamsSchema }),
  getOutletByCodeController,
);
