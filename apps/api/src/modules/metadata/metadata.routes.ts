import { Router, type Router as ExpressRouter } from "express";
import { getOutletController } from "./metadata.controller";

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
