import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  createAdminUser,
  deactivateAdminUser,
  getAdminUsers,
  updateAdminUser,
} from "@/services/superadmin/admin-users.service";

// `market` only scopes the query cache key — the API resolves the country from
// the request context (single-market deployment).
export function superadminAdminUsersKey(market: Market) {
  return ["superadmin", "admin-users", market] as const;
}

export function useSuperAdminAdminUsers(market: Market) {
  return useQuery({
    queryKey: superadminAdminUsersKey(market),
    queryFn: getAdminUsers,
  });
}

export function useCreateAdminUser(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAdminUser,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: superadminAdminUsersKey(market),
      });
    },
  });
}

export function useUpdateAdminUser(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAdminUser,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: superadminAdminUsersKey(market),
      });
    },
  });
}

export function useDeactivateAdminUser(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deactivateAdminUser,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: superadminAdminUsersKey(market),
      });
    },
  });
}
