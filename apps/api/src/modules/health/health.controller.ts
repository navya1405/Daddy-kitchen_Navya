import type { Request, Response } from "express";

import { sendSuccess } from "@/lib/response.js";
import {
  getHealthStatus,
  getReadinessStatus,
} from "@/modules/health/health.service.js";

export function getLivenessController(_req: Request, res: Response) {
  return sendSuccess(res, { status: "ok" });
}

export async function getReadinessController(_req: Request, res: Response) {
  const readiness = await getReadinessStatus();

  return sendSuccess(res, readiness, {
    statusCode: readiness.ready ? 200 : 503,
  });
}

export async function getHealthController(req: Request, res: Response) {
  return sendSuccess(res, await getHealthStatus(req.context));
}
