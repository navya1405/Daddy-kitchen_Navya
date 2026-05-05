import { Router, type Router as ExpressRouter } from "express";

import {
  getHealthController,
  getLivenessController,
  getReadinessController,
} from "@/modules/health/health.controller.js";

export const healthRouter: ExpressRouter = Router();

/**
 * @openapi
 * /livez:
 *   get:
 *     tags: [Health]
 *     summary: Check API liveness
 *     responses:
 *       200:
 *         description: API process alive.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LivenessResponse'
 */
healthRouter.get("/livez", getLivenessController);

/**
 * @openapi
 * /readyz:
 *   get:
 *     tags: [Health]
 *     summary: Check API readiness
 *     responses:
 *       200:
 *         description: API ready.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ReadinessResponse'
 *       503:
 *         description: API not ready.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ReadinessResponse'
 */
healthRouter.get("/readyz", getReadinessController);

/**
 * @openapi
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: Get health details
 *     parameters:
 *       - $ref: '#/components/parameters/MarketHeader'
 *       - $ref: '#/components/parameters/RequestIdHeader'
 *     responses:
 *       200:
 *         description: Health payload.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 */
healthRouter.get("/health", getHealthController);
