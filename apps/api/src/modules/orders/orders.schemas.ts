import {
  PublicOrderCancelRequestSchema,
  PublicOrderCreateRequestSchema,
} from "@repo/shared";
import { z } from "zod";

export { PublicOrderCancelRequestSchema, PublicOrderCreateRequestSchema };

export const publicOrderParamsSchema = z.object({
  publicId: z.string().trim().min(1).max(128),
});

export type PublicOrderParams = z.infer<typeof publicOrderParamsSchema>;
