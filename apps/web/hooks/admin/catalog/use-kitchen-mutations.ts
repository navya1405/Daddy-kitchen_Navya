import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import { updateAdminKitchenStatus } from "@/services/admin/catalog.service";

import { adminKitchensKey } from "./use-kitchens";

export function useUpdateAdminKitchenStatus(market: Market) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAdminKitchenStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKitchensKey(market) });
    },
  });
}
