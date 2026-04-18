import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  AdminListMenuItemsQuery,
  Market,
  MenuItemStatusFilter,
} from "@repo/shared";

import {
  createAdminMenuItem,
  deleteAdminMenuItem,
  getAdminMenuItems,
  updateAdminMenuItem,
  updateAdminMenuItemPrice,
  updateAdminMenuItemStatus,
} from "@/services/admin/catalog.service";

import { adminKitchensKey } from "./use-kitchens";

export function adminMenuItemsKey(
  market: Market,
  query: AdminListMenuItemsQuery = {},
) {
  return [
    "admin",
    "menu-items",
    market,
    query.kitchenId ?? "all",
    query.status ?? "all",
    query.search ?? "",
  ] as const;
}

type UseAdminMenuItemsArgs = {
  kitchenId?: string;
  status?: MenuItemStatusFilter;
  search?: string;
};

export function useAdminMenuItems(
  market: Market,
  args: UseAdminMenuItemsArgs = {},
) {
  const query: AdminListMenuItemsQuery = {
    ...(args.kitchenId ? { kitchenId: args.kitchenId } : {}),
    ...(args.status ? { status: args.status } : {}),
    ...(args.search ? { search: args.search } : {}),
  };

  return useQuery({
    queryKey: adminMenuItemsKey(market, query),
    queryFn: () => getAdminMenuItems(query),
  });
}

function invalidateMenu(
  queryClient: ReturnType<typeof useQueryClient>,
  market: Market,
) {
  queryClient.invalidateQueries({
    queryKey: ["admin", "menu-items", market],
  });
  queryClient.invalidateQueries({ queryKey: adminKitchensKey(market) });
}

export function useCreateAdminMenuItem(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminMenuItem,
    onSuccess: () => invalidateMenu(queryClient, market),
  });
}

export function useUpdateAdminMenuItem(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminMenuItem,
    onSuccess: () => invalidateMenu(queryClient, market),
  });
}

export function useUpdateAdminMenuItemPrice(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminMenuItemPrice,
    onSuccess: () => invalidateMenu(queryClient, market),
  });
}

export function useUpdateAdminMenuItemStatus(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminMenuItemStatus,
    onSuccess: () => invalidateMenu(queryClient, market),
  });
}

export function useDeleteAdminMenuItem(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAdminMenuItem,
    onSuccess: () => invalidateMenu(queryClient, market),
  });
}
