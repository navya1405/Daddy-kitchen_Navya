import { z } from "zod";

import { AppStageSchema, MarketSchema } from "@repo/shared";

export const healthDependencySchema = z.object({
  name: z.literal("database"),
  required: z.literal(true),
  status: z.enum(["unknown", "ready", "failed"]),
  checkedAt: z.string().nullable(),
  message: z.string().nullable(),
});

export const livenessSchema = z.object({
  status: z.literal("ok"),
});

export const readinessSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  ready: z.boolean(),
  dependencies: z.array(healthDependencySchema),
});

export const healthSchema = z.object({
  app: z.string(),
  stage: AppStageSchema,
  market: MarketSchema,
  requestId: z.string(),
  uptimeSeconds: z.number(),
  timestamp: z.string(),
  stopping: z.boolean(),
  dependencies: z.array(healthDependencySchema),
});
