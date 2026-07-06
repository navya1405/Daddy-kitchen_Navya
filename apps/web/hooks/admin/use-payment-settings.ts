import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  getAdminPaymentSettings,
  updateAdminPaymentSettings,
} from "@/services/admin/payment-settings.service";

export function adminPaymentSettingsKey(market: Market) {
  return ["admin", "payment-settings", market] as const;
}

export function useAdminPaymentSettings(market: Market) {
  return useQuery({
    queryKey: adminPaymentSettingsKey(market),
    queryFn: getAdminPaymentSettings,
  });
}

export function useUpdateAdminPaymentSettings(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminPaymentSettings,
    onSuccess: (data) => {
      queryClient.setQueryData(adminPaymentSettingsKey(market), data);
    },
  });
}
