import { useMutation, useQueryClient } from "@tanstack/react-query";

import { adminStaffAssignmentsKey } from "@/hooks/admin/staff/use-staff-role-assignments";
import {
  createAdminStaffRoleAssignment,
  deactivateAdminStaffRoleAssignment,
  updateAdminStaffRoleAssignment,
} from "@/services/admin/staff.service";

export function useCreateAdminStaffRoleAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminStaffRoleAssignment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminStaffAssignmentsKey });
    },
  });
}

export function useUpdateAdminStaffRoleAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminStaffRoleAssignment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminStaffAssignmentsKey });
    },
  });
}

export function useDeactivateAdminStaffRoleAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateAdminStaffRoleAssignment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminStaffAssignmentsKey });
    },
  });
}
