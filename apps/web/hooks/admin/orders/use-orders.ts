import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AdminOrderListQuery, Market } from "@repo/shared";

import {
  assignAdminOrderDelivery,
  cancelAdminOrder,
  getAdminOrderDetail,
  getAdminOrderRefundPreview,
  listAdminOrderDeliveryPartners,
  listAdminOrders,
} from "@/services/admin/orders.service";

// FR-100: order figures should stay reasonably fresh while an operator watches
// the board. Poll on a 30s cadence, matching the dashboard refresh window.
const ORDERS_REFRESH_MS = 30_000;

export function adminOrdersKey(market: Market, query: AdminOrderListQuery) {
  return ["admin", "orders", market, query] as const;
}

export function adminOrderDetailKey(market: Market, id: string) {
  return ["admin", "orders", market, "detail", id] as const;
}

export function adminOrderDeliveryPartnersKey(market: Market) {
  return ["admin", "orders", market, "delivery-partners"] as const;
}

export function adminOrderRefundPreviewKey(market: Market, id: string) {
  return ["admin", "orders", market, "refund-preview", id] as const;
}

export function useAdminOrders(market: Market, query: AdminOrderListQuery) {
  return useQuery({
    queryKey: adminOrdersKey(market, query),
    queryFn: () => listAdminOrders(query),
    refetchInterval: ORDERS_REFRESH_MS,
    placeholderData: (previous) => previous,
  });
}

export function useAdminOrderDetail(market: Market, id: string | null) {
  return useQuery({
    queryKey: adminOrderDetailKey(market, id ?? "none"),
    queryFn: () => getAdminOrderDetail(id as string),
    enabled: Boolean(id),
  });
}

export function useAdminOrderDeliveryPartners(
  market: Market,
  enabled: boolean,
) {
  return useQuery({
    queryKey: adminOrderDeliveryPartnersKey(market),
    queryFn: listAdminOrderDeliveryPartners,
    enabled,
  });
}

export function useAdminOrderRefundPreview(
  market: Market,
  id: string | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: adminOrderRefundPreviewKey(market, id ?? "none"),
    queryFn: () => getAdminOrderRefundPreview(id as string),
    enabled: Boolean(id) && enabled,
  });
}

function useInvalidateOrders(market: Market) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: ["admin", "orders", market] });
}

export function useCancelAdminOrder(market: Market) {
  const invalidate = useInvalidateOrders(market);
  return useMutation({
    mutationFn: cancelAdminOrder,
    onSuccess: invalidate,
  });
}

export function useAssignAdminOrderDelivery(market: Market) {
  const invalidate = useInvalidateOrders(market);
  return useMutation({
    mutationFn: assignAdminOrderDelivery,
    onSuccess: invalidate,
  });
}
