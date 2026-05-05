import { Router, type Router as ExpressRouter } from "express";

import { validate } from "@/middleware/validate.js";

import { resolveServiceabilityController } from "./serviceability.controller.js";
import { PublicServiceabilityRequestSchema } from "./serviceability.schemas";

export const serviceabilityRouter: ExpressRouter = Router();

/**
 * @openapi
 * /serviceability:
 *   post:
 *     tags: [Metadata]
 *     summary: Resolve a public location to an outlet
 *     requestBody:
 *       required: true
 *     responses:
 *       200:
 *         description: Serviceability result.
 */
serviceabilityRouter.post(
  "/",
  validate({ body: PublicServiceabilityRequestSchema }),
  resolveServiceabilityController,
);
