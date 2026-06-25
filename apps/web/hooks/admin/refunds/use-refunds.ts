import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AdminRefundListQuery, Market } from "@repo/shared";

import {
  getAdminRefundDetail,
  listAdminRefunds,
  retryAdminRefund,
} from "@/services/admin/refunds.service";

const REFUNDS_REFRESH_MS = 30_000;

export function adminRefundsKey(market: Market, query: AdminRefundListQuery) {
  return ["admin", "refunds", market, query] as const;
}

export function adminRefundDetailKey(market: Market, id: string) {
  return ["admin", "refunds", market, "detail", id] as const;
}

export function useAdminRefunds(market: Market, query: AdminRefundListQuery) {
  return useQuery({
    queryKey: adminRefundsKey(market, query),
    queryFn: () => listAdminRefunds(query),
    refetchInterval: REFUNDS_REFRESH_MS,
    placeholderData: (previous) => previous,
  });
}

export function useAdminRefundDetail(market: Market, id: string | null) {
  return useQuery({
    queryKey: adminRefundDetailKey(market, id ?? "none"),
    queryFn: () => getAdminRefundDetail(id as string),
    enabled: Boolean(id),
  });
}

export function useRetryAdminRefund(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: retryAdminRefund,
    onSuccess: (refund) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "refunds", market] });
      queryClient.invalidateQueries({
        queryKey: adminRefundDetailKey(market, refund.id),
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "orders", market] });
    },
  });
}
