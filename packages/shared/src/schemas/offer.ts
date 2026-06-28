import { z } from "zod";

const marketSchema = z.enum(["UK", "IN"]);
const optionalNullableUrl = z
  .union([z.string().trim().url(), z.null()])
  .optional();

export const AdminOfferDtoSchema = z.object({
  id: z.string().uuid(),
  imageUrl: z.string().url(),
  linkUrl: z.string().url().nullable(),
  displayOrder: z.number().int(),
  isActive: z.boolean(),
  market: marketSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const AdminCreateOfferSchema = z.object({
  imageUrl: z.string().trim().url().optional(),
  linkUrl: optionalNullableUrl,
  displayOrder: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

export const AdminUpdateOfferSchema = AdminCreateOfferSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: "At least one offer field must be updated.",
  },
);

export const adminOfferIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export type AdminOfferDto = z.infer<typeof AdminOfferDtoSchema>;
export type AdminCreateOfferInput = z.infer<typeof AdminCreateOfferSchema>;
export type AdminUpdateOfferInput = z.infer<typeof AdminUpdateOfferSchema>;
export type AdminOfferIdParams = z.infer<typeof adminOfferIdParamsSchema>;
