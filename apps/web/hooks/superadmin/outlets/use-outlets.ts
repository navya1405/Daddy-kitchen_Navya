import { useQuery } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import { getOutlets, getUsers } from "@/services/superadmin/outlets.service";

export function superadminOutletsKey(market: Market) {
  return ["superadmin", "outlets", market] as const;
}

export function superadminUsersKey(market: Market) {
  return ["superadmin", "users", market] as const;
}

export function useSuperAdminOutlets(market: Market) {
  return useQuery({
    queryKey: superadminOutletsKey(market),
    queryFn: getOutlets,
  });
}

export function useSuperAdminUsers(market: Market) {
  return useQuery({
    queryKey: superadminUsersKey(market),
    queryFn: getUsers,
  });
}
