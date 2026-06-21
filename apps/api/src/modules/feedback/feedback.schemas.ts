import { CustomerFeedbackSubmitRequestSchema } from "@repo/shared";
import { z } from "zod";

export { CustomerFeedbackSubmitRequestSchema };

export const feedbackOrderParamsSchema = z.object({
  orderId: z.string().trim().min(1).max(128),
});

export type FeedbackOrderParams = z.infer<typeof feedbackOrderParamsSchema>;
