import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AdminListPreOrderSlotsQuery, Market } from "@repo/shared";

import {
  createAdminPreOrderSlot,
  createAdminPreOrderSlotItem,
  deactivateAdminPreOrderSlot,
  deactivateAdminPreOrderSlotItem,
  getAdminPreOrderSlots,
  updateAdminPreOrderSlot,
  updateAdminPreOrderSlotItem,
} from "@/services/admin/preorder.service";

export function adminPreOrderSlotsKey(
  market: Market,
  query: AdminListPreOrderSlotsQuery = { includeInactive: false },
) {
  return [
    "admin",
    "preorder-slots",
    market,
    query.kitchenId ?? "all",
    query.date ?? "all",
    query.includeInactive ? "with-inactive" : "active",
  ] as const;
}

function invalidatePreOrderSlots(
  queryClient: ReturnType<typeof useQueryClient>,
  market: Market,
) {
  queryClient.invalidateQueries({
    queryKey: ["admin", "preorder-slots", market],
  });
}

export function useAdminPreOrderSlots(
  market: Market,
  query: AdminListPreOrderSlotsQuery = { includeInactive: false },
) {
  return useQuery({
    queryKey: adminPreOrderSlotsKey(market, query),
    queryFn: () => getAdminPreOrderSlots(query),
  });
}

export function useCreateAdminPreOrderSlot(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminPreOrderSlot,
    onSuccess: () => invalidatePreOrderSlots(queryClient, market),
  });
}

export function useUpdateAdminPreOrderSlot(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminPreOrderSlot,
    onSuccess: () => invalidatePreOrderSlots(queryClient, market),
  });
}

export function useDeactivateAdminPreOrderSlot(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateAdminPreOrderSlot,
    onSuccess: () => invalidatePreOrderSlots(queryClient, market),
  });
}

export function useCreateAdminPreOrderSlotItem(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminPreOrderSlotItem,
    onSuccess: () => invalidatePreOrderSlots(queryClient, market),
  });
}

export function useUpdateAdminPreOrderSlotItem(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminPreOrderSlotItem,
    onSuccess: () => invalidatePreOrderSlots(queryClient, market),
  });
}

export function useDeactivateAdminPreOrderSlotItem(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateAdminPreOrderSlotItem,
    onSuccess: () => invalidatePreOrderSlots(queryClient, market),
  });
}
