import { useMutation, useQueryClient } from "@tanstack/react-query";

import type {
  KdsDeliveryAssignmentRequest,
  KdsDeliveryStatusRequest,
  KdsOrderDetailDto,
} from "@repo/shared";

import { kdsKeys } from "@/lib/kds/kds-query-keys";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";
import {
  setKdsDeliveryAssignment,
  updateKdsDeliveryStatus,
} from "@/services/kds/kds.service";

import { useKdsInvalidator } from "./use-kds-invalidator";

export function useSetKdsDeliveryAssignment() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();
  const invalidate = useKdsInvalidator();

  return useMutation({
    mutationFn: (vars: {
      orderId: string;
      body: KdsDeliveryAssignmentRequest;
    }) => setKdsDeliveryAssignment(outletCode, vars.orderId, vars.body),
    onSuccess: (detail: KdsOrderDetailDto) => {
      qc.setQueryData(kdsKeys.order(outletCode, detail.id), detail);
      qc.invalidateQueries({ queryKey: kdsKeys.deliveryStaff(outletCode) });
      invalidate();
    },
  });
}

export function useUpdateKdsDeliveryStatus() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();
  const invalidate = useKdsInvalidator();

  return useMutation({
    mutationFn: (vars: { orderId: string; body: KdsDeliveryStatusRequest }) =>
      updateKdsDeliveryStatus(outletCode, vars.orderId, vars.body),
    onSuccess: (detail: KdsOrderDetailDto) => {
      qc.setQueryData(kdsKeys.order(outletCode, detail.id), detail);
      invalidate();
    },
  });
}
