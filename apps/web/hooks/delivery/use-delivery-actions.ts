import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import type {
  DeliveryEtaRequest,
  DeliveryFailedRequest,
  DeliveryOrderDetailDto,
} from "@repo/shared";

import { deliveryKeys } from "@/lib/delivery/delivery-query-keys";
import {
  collectDeliveryPayment,
  markDeliveryDelivered,
  markDeliveryFailed,
  markDeliveryPickedUp,
  updateDeliveryEta,
} from "@/services/delivery/delivery.service";

function useInvalidateDelivery() {
  const qc = useQueryClient();
  return useCallback(() => {
    qc.invalidateQueries({ queryKey: deliveryKeys.orders() });
  }, [qc]);
}

export function useMarkDeliveryPickedUp() {
  const qc = useQueryClient();
  const invalidate = useInvalidateDelivery();

  return useMutation({
    mutationFn: (vars: { orderId: string }) =>
      markDeliveryPickedUp(vars.orderId),
    onSuccess: (detail: DeliveryOrderDetailDto) => {
      qc.setQueryData(deliveryKeys.order(detail.id), detail);
      invalidate();
    },
  });
}

export function useMarkDeliveryDelivered() {
  const qc = useQueryClient();
  const invalidate = useInvalidateDelivery();

  return useMutation({
    mutationFn: (vars: { orderId: string }) =>
      markDeliveryDelivered(vars.orderId),
    onSuccess: (detail: DeliveryOrderDetailDto) => {
      qc.setQueryData(deliveryKeys.order(detail.id), detail);
      invalidate();
    },
  });
}

export function useCollectDeliveryPayment() {
  const qc = useQueryClient();
  const invalidate = useInvalidateDelivery();

  return useMutation({
    mutationFn: (vars: { orderId: string }) =>
      collectDeliveryPayment(vars.orderId),
    onSuccess: (detail: DeliveryOrderDetailDto) => {
      qc.setQueryData(deliveryKeys.order(detail.id), detail);
      invalidate();
    },
  });
}

export function useMarkDeliveryFailed() {
  const qc = useQueryClient();
  const invalidate = useInvalidateDelivery();

  return useMutation({
    mutationFn: (vars: { orderId: string; body: DeliveryFailedRequest }) =>
      markDeliveryFailed(vars.orderId, vars.body),
    onSuccess: (detail: DeliveryOrderDetailDto) => {
      qc.setQueryData(deliveryKeys.order(detail.id), detail);
      invalidate();
    },
  });
}

export function useUpdateDeliveryEta() {
  const qc = useQueryClient();
  const invalidate = useInvalidateDelivery();

  return useMutation({
    mutationFn: (vars: { orderId: string; body: DeliveryEtaRequest }) =>
      updateDeliveryEta(vars.orderId, vars.body),
    onSuccess: (detail: DeliveryOrderDetailDto) => {
      qc.setQueryData(deliveryKeys.order(detail.id), detail);
      invalidate();
    },
  });
}
