import { useQuery } from "@tanstack/react-query";

import { getAdminStaffRoleAssignments } from "@/services/admin/staff.service";

export const adminStaffAssignmentsKey = [
  "admin",
  "staff",
  "assignments",
] as const;

export function useAdminStaffRoleAssignments() {
  return useQuery({
    queryKey: adminStaffAssignmentsKey,
    queryFn: () => getAdminStaffRoleAssignments(),
  });
}
