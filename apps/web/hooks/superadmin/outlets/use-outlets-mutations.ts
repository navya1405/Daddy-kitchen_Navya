import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  createOutlet,
  deleteOutlet,
  grantOutletAccess,
  updateOutlet,
} from "@/services/superadmin/outlets.service";

import { superadminOutletsKey } from "./use-outlets";

export function useCreateOutlet(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createOutlet,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: superadminOutletsKey(market) });
    },
  });
}

export function useUpdateOutlet(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateOutlet,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: superadminOutletsKey(market) });
    },
  });
}

export function useDeleteOutlet(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteOutlet,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: superadminOutletsKey(market) });
    },
  });
}

export function useGrantOutletAccess() {
  return useMutation({
    mutationFn: grantOutletAccess,
  });
}
