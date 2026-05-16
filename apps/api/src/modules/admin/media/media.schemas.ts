import { z } from "zod";

export {
  ConfirmUploadRequestSchema,
  DeleteMediaByUrlRequestSchema,
  MediaDownloadQuerySchema,
  PresignedUploadRequestSchema,
} from "@repo/shared";

export const mediaAssetIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export type MediaAssetIdParams = z.infer<typeof mediaAssetIdParamsSchema>;
