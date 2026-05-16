import { useMutation, useQueryClient } from "@tanstack/react-query";

import type {
  KdsOrderAcceptRequest,
  KdsOrderCancelRequest,
  KdsOrderDetailDto,
  KdsOrderItemStatusRequest,
  KdsOrderStatusRequest,
} from "@repo/shared";

import { kdsKeys } from "@/lib/kds/kds-query-keys";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";
import {
  acceptKdsOrder,
  cancelKdsOrder,
  updateKdsOrderItemStatus,
  updateKdsOrderStatus,
} from "@/services/kds/kds.service";

import { useKdsInvalidator } from "./use-kds-invalidator";

export function useAcceptKdsOrder() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();
  const invalidate = useKdsInvalidator();

  return useMutation({
    mutationFn: (vars: { orderId: string; body?: KdsOrderAcceptRequest }) =>
      acceptKdsOrder(outletCode, vars.orderId, vars.body ?? {}),
    onSuccess: (detail: KdsOrderDetailDto) => {
      qc.setQueryData(kdsKeys.order(outletCode, detail.id), detail);
      invalidate();
    },
  });
}

export function useCancelKdsOrder() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();
  const invalidate = useKdsInvalidator();

  return useMutation({
    mutationFn: (vars: { orderId: string; body: KdsOrderCancelRequest }) =>
      cancelKdsOrder(outletCode, vars.orderId, vars.body),
    onSuccess: (detail: KdsOrderDetailDto) => {
      qc.setQueryData(kdsKeys.order(outletCode, detail.id), detail);
      invalidate();
    },
  });
}

export function useUpdateKdsOrderStatus() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();
  const invalidate = useKdsInvalidator();

  return useMutation({
    mutationFn: (vars: { orderId: string; body: KdsOrderStatusRequest }) =>
      updateKdsOrderStatus(outletCode, vars.orderId, vars.body),
    onSuccess: (detail: KdsOrderDetailDto) => {
      qc.setQueryData(kdsKeys.order(outletCode, detail.id), detail);
      invalidate();
    },
  });
}

export function useUpdateKdsOrderItemStatus() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();
  const invalidate = useKdsInvalidator();

  return useMutation({
    mutationFn: (vars: {
      orderId: string;
      itemId: string;
      body: KdsOrderItemStatusRequest;
    }) =>
      updateKdsOrderItemStatus(
        outletCode,
        vars.orderId,
        vars.itemId,
        vars.body,
      ),
    onSuccess: (detail: KdsOrderDetailDto) => {
      qc.setQueryData(kdsKeys.order(outletCode, detail.id), detail);
      invalidate();
    },
  });
}
