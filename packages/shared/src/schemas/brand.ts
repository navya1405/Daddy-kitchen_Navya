import { z } from "zod";

const optionalNullableTrimmedString = (max: number) =>
  z.string().trim().max(max).nullable().optional();

const optionalNullableUrl = z
  .union([z.string().trim().url(), z.null()])
  .optional();

export const BrandDtoSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  logoUrl: z.string().nullable(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminCreateBrandSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, {
      message: "Code must use lowercase letters, numbers, and hyphens only.",
    }),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, {
      message: "Slug must use lowercase letters, numbers, and hyphens only.",
    }),
  name: z.string().trim().min(2).max(120),
  description: optionalNullableTrimmedString(500),
  logoUrl: optionalNullableUrl,
  sortOrder: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

export const AdminUpdateBrandSchema = AdminCreateBrandSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: "At least one brand field must be updated.",
  },
);

export const adminBrandIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export type BrandDto = z.infer<typeof BrandDtoSchema>;
export type AdminCreateBrandInput = z.infer<typeof AdminCreateBrandSchema>;
export type AdminUpdateBrandInput = z.infer<typeof AdminUpdateBrandSchema>;
export type AdminBrandIdParams = z.infer<typeof adminBrandIdParamsSchema>;
