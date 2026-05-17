import { useQuery } from "@tanstack/react-query";

import { getAdminStaffUsers } from "@/services/admin/staff.service";

export function adminStaffUsersKey(search?: string) {
  return ["admin", "staff", "users", search?.trim() ?? ""] as const;
}

export function useAdminStaffUsers(search?: string) {
  return useQuery({
    queryKey: adminStaffUsersKey(search),
    queryFn: () => getAdminStaffUsers(search),
  });
}
