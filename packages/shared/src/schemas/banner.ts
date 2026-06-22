import { z } from "zod";

const marketSchema = z.enum(["UK", "IN"]);
const optionalNullableUrl = z
  .union([z.string().trim().url(), z.null()])
  .optional();

export const AdminBannerDtoSchema = z.object({
  id: z.string().uuid(),
  title: z.string().nullable(),
  imageUrl: z.string().url(),
  mobileImageUrl: z.string().url().nullable(),
  linkUrl: z.string().url().nullable(),
  displayOrder: z.number().int(),
  isActive: z.boolean(),
  market: marketSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminCreateBannerSchema = z.object({
  title: z
    .union([z.string().trim().max(120), z.null()])
    .optional(),
  imageUrl: z.string().trim().url().optional(),
  mobileImageUrl: optionalNullableUrl,
  linkUrl: optionalNullableUrl,
  displayOrder: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

export const AdminUpdateBannerSchema = AdminCreateBannerSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: "At least one banner field must be updated.",
  },
);

export const adminBannerIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export type AdminBannerDto = z.infer<typeof AdminBannerDtoSchema>;
export type AdminCreateBannerInput = z.infer<typeof AdminCreateBannerSchema>;
export type AdminUpdateBannerInput = z.infer<typeof AdminUpdateBannerSchema>;
export type AdminBannerIdParams = z.infer<typeof adminBannerIdParamsSchema>;
