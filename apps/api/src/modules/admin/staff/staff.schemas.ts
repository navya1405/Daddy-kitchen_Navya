import {
  AdminCreateStaffRoleAssignmentSchema,
  AdminUpdateStaffRoleAssignmentSchema,
} from "@repo/shared";
import { z } from "zod";

export const staffRoleAssignmentIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export const staffUsersQuerySchema = z.object({
  search: z.string().trim().min(1).max(120).optional(),
});

export {
  AdminCreateStaffRoleAssignmentSchema,
  AdminUpdateStaffRoleAssignmentSchema,
};

export type StaffRoleAssignmentIdParams = z.infer<
  typeof staffRoleAssignmentIdParamsSchema
>;
export type StaffUsersQuery = z.infer<typeof staffUsersQuerySchema>;
