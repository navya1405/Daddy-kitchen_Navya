import { z } from "zod";

/**
 * Paginated user search used by admin/superadmin tools that need to attach an
 * action to a specific registered account — currently issuing account-bound
 * gift cards. Search matches on email only (the unique account handle); the
 * result carries enough to confirm the right person before selecting them.
 */
export const AdminUserSearchQuerySchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export const AdminUserSearchItemDtoSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string().email(),
  emailVerified: z.boolean(),
  createdAt: z.string().datetime(),
});

export const AdminUserSearchResponseDtoSchema = z.object({
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  users: z.array(AdminUserSearchItemDtoSchema),
});

export type AdminUserSearchQuery = z.infer<typeof AdminUserSearchQuerySchema>;
export type AdminUserSearchItemDto = z.infer<
  typeof AdminUserSearchItemDtoSchema
>;
export type AdminUserSearchResponseDto = z.infer<
  typeof AdminUserSearchResponseDtoSchema
>;
