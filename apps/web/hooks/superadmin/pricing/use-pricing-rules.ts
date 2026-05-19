import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Market } from "@repo/shared";

import {
  createSuperadminPricingRule,
  deactivateSuperadminPricingRule,
  getSuperadminPricingRules,
  updateSuperadminPricingRule,
} from "@/services/superadmin/pricing.service";

export function superadminPricingRulesKey(market: Market) {
  return ["superadmin", "pricing-rules", market] as const;
}

export function useSuperadminPricingRules(market: Market) {
  return useQuery({
    queryKey: superadminPricingRulesKey(market),
    queryFn: getSuperadminPricingRules,
  });
}

export function useCreateSuperadminPricingRule(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSuperadminPricingRule,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: superadminPricingRulesKey(market),
      });
    },
  });
}

export function useUpdateSuperadminPricingRule(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSuperadminPricingRule,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: superadminPricingRulesKey(market),
      });
    },
  });
}

export function useDeactivateSuperadminPricingRule(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateSuperadminPricingRule,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: superadminPricingRulesKey(market),
      });
    },
  });
}
