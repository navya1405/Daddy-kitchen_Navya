import { z } from "zod";

/**
 * Super Admin — Admin User Management (SA-03) contracts — FR-139–143.
 *
 * The Super Admin portal is COUNTRY-SCOPED: each market (UK, IN) runs as a fully
 * separate stack with its own database, so a running instance only ever manages
 * one country's admin users — the market resolved from the request context. An
 * admin user is a `User` holding a portal `UserMembership` in one of the roles
 * below, across any outlet in that country (cross-outlet, never cross-market).
 *
 * Role mapping (FR-143). The `MembershipRole` enum has no `restaurant_manager`
 * or `kitchen_manager` value (removed in migration 20260517113237), so the
 * three SRS roles reuse the closest existing enum values — no migration:
 *   - `outlet_admin`   → "Restaurant Manager"
 *   - `kitchen_staff`  → "Kitchen Manager"
 *   - `reports_viewer` → "Reports Viewer"
 */
export const SuperAdminAdminUserRoleSchema = z.enum([
  "outlet_admin",
  "kitchen_staff",
  "reports_viewer",
]);

export const SuperAdminAdminUserDtoSchema = z.object({
  // Identity is the membership (assignment) — a user may hold several rows.
  id: z.uuid(),
  userId: z.uuid(),
  name: z.string(),
  email: z.email(),
  emailVerified: z.boolean(),
  role: SuperAdminAdminUserRoleSchema,
  // Null = country-wide assignment (no single outlet).
  outletId: z.uuid().nullable(),
  outletCode: z.string().nullable(),
  outletName: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const SuperAdminAdminUsersListDtoSchema = z.object({
  adminUsers: z.array(SuperAdminAdminUserDtoSchema),
});

export const SuperAdminCreateAdminUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: SuperAdminAdminUserRoleSchema,
  // Optional: omit/null for a country-wide reports viewer.
  outletId: z.uuid().nullable().optional(),
});

export const SuperAdminUpdateAdminUserSchema = z
  .object({
    role: SuperAdminAdminUserRoleSchema.optional(),
    outletId: z.uuid().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one admin user field must be updated.",
  });

export const superAdminAdminUserIdParamsSchema = z.object({
  id: z.uuid(),
});

export const superAdminAdminUserRoleSchema = SuperAdminAdminUserRoleSchema;
export const superAdminAdminUserDtoSchema = SuperAdminAdminUserDtoSchema;
export const superAdminAdminUsersListDtoSchema =
  SuperAdminAdminUsersListDtoSchema;
export const superAdminCreateAdminUserSchema = SuperAdminCreateAdminUserSchema;
export const superAdminUpdateAdminUserSchema = SuperAdminUpdateAdminUserSchema;

export type SuperAdminAdminUserRole = z.infer<
  typeof SuperAdminAdminUserRoleSchema
>;
export type SuperAdminAdminUserDto = z.infer<
  typeof SuperAdminAdminUserDtoSchema
>;
export type SuperAdminAdminUsersListDto = z.infer<
  typeof SuperAdminAdminUsersListDtoSchema
>;
export type SuperAdminCreateAdminUserInput = z.infer<
  typeof SuperAdminCreateAdminUserSchema
>;
export type SuperAdminUpdateAdminUserInput = z.infer<
  typeof SuperAdminUpdateAdminUserSchema
>;
export type SuperAdminAdminUserIdParams = z.infer<
  typeof superAdminAdminUserIdParamsSchema
>;
