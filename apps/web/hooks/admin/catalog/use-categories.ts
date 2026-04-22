import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  createAdminKitchenCategory,
  deleteAdminKitchenCategory,
  getAdminKitchenCategories,
  updateAdminKitchenCategory,
} from "@/services/admin/catalog.service";

import { adminKitchensKey } from "./use-kitchens";

export function adminKitchenCategoriesKey(market: Market, kitchenId: string) {
  return ["admin", "kitchens", market, kitchenId, "categories"] as const;
}

export function useAdminKitchenCategories(
  market: Market,
  kitchenId: string | null,
) {
  return useQuery({
    queryKey: adminKitchenCategoriesKey(market, kitchenId ?? "none"),
    queryFn: () => getAdminKitchenCategories(kitchenId!),
    enabled: Boolean(kitchenId),
  });
}

function invalidateCategories(
  queryClient: ReturnType<typeof useQueryClient>,
  market: Market,
  kitchenId: string,
) {
  queryClient.invalidateQueries({
    queryKey: adminKitchenCategoriesKey(market, kitchenId),
  });
  queryClient.invalidateQueries({ queryKey: adminKitchensKey(market) });
}

export function useCreateAdminKitchenCategory(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminKitchenCategory,
    onSuccess: (_result, variables) =>
      invalidateCategories(queryClient, market, variables.kitchenId),
  });
}

export function useUpdateAdminKitchenCategory(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminKitchenCategory,
    onSuccess: (_result, variables) =>
      invalidateCategories(queryClient, market, variables.kitchenId),
  });
}

export function useDeleteAdminKitchenCategory(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAdminKitchenCategory,
    onSuccess: (_result, variables) =>
      invalidateCategories(queryClient, market, variables.kitchenId),
  });
}
