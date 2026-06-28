import { z } from "zod";

const marketSchema = z.enum(["UK", "IN"]);

export const mediaTargetSchema = z.enum([
  "menu_item_image",
  "brand_logo",
  "banner",
  "banner_mobile",
  "offer",
  "review_photo",
  "export",
  "invoice",
  "audit_export",
]);
export type MediaTarget = z.infer<typeof mediaTargetSchema>;

export const publicMediaTargets = [
  "menu_item_image",
  "brand_logo",
  "banner",
  "banner_mobile",
  "offer",
  "review_photo",
] as const satisfies readonly MediaTarget[];

export const privateMediaTargets = [
  "export",
  "invoice",
  "audit_export",
] as const satisfies readonly MediaTarget[];

export const mediaTargetMimeTypes: Record<MediaTarget, string[]> = {
  menu_item_image: ["image/jpeg", "image/png", "image/webp"],
  brand_logo: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
  banner: ["image/jpeg", "image/png", "image/webp"],
  banner_mobile: ["image/jpeg", "image/png", "image/webp"],
  offer: ["image/jpeg", "image/png", "image/webp"],
  review_photo: ["image/jpeg", "image/png", "image/webp"],
  export: ["text/csv"],
  invoice: ["application/pdf"],
  audit_export: ["text/csv"],
};

export const mediaTargetMaxSize: Record<MediaTarget, number> = {
  menu_item_image: 5 * 1024 * 1024,
  brand_logo: 2 * 1024 * 1024,
  banner: 5 * 1024 * 1024,
  banner_mobile: 5 * 1024 * 1024,
  offer: 2 * 1024 * 1024,
  review_photo: 5 * 1024 * 1024,
  export: 50 * 1024 * 1024,
  invoice: 10 * 1024 * 1024,
  audit_export: 50 * 1024 * 1024,
};

export const PresignedUploadRequestSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(127),
  target: mediaTargetSchema,
  entityId: z.string().uuid().optional(),
});

export const ConfirmUploadRequestSchema = z.object({
  objectKey: z.string().trim().min(1).max(512),
});

export const DeleteMediaByUrlRequestSchema = z.object({
  cdnUrl: z.string().trim().url(),
});

export const PresignedUploadResponseSchema = z.object({
  uploadUrl: z.string().url(),
  objectKey: z.string(),
  cdnUrl: z.string().url(),
  expiresInSeconds: z.number().int().positive(),
  maxSizeBytes: z.number().int().positive(),
});

export const MediaDownloadQuerySchema = z.object({
  key: z.string().trim().min(1).max(512),
});

export const MediaDownloadResponseSchema = z.object({
  downloadUrl: z.string().url(),
  expiresInSeconds: z.number().int().positive(),
});

export const MediaAssetDtoSchema = z.object({
  id: z.string().uuid(),
  market: marketSchema,
  target: mediaTargetSchema,
  entityId: z.string().uuid().nullable(),
  objectKey: z.string(),
  cdnUrl: z.string(),
  fileName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().int().nullable(),
  isPublic: z.boolean(),
  uploadedAt: z.string().nullable(),
  createdAt: z.string(),
});

export type PresignedUploadRequest = z.infer<
  typeof PresignedUploadRequestSchema
>;
export type ConfirmUploadRequest = z.infer<typeof ConfirmUploadRequestSchema>;
export type DeleteMediaByUrlRequest = z.infer<
  typeof DeleteMediaByUrlRequestSchema
>;
export type PresignedUploadResponse = z.infer<
  typeof PresignedUploadResponseSchema
>;
export type MediaDownloadQuery = z.infer<typeof MediaDownloadQuerySchema>;
export type MediaDownloadResponse = z.infer<typeof MediaDownloadResponseSchema>;
export type MediaAssetDto = z.infer<typeof MediaAssetDtoSchema>;
