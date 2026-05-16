import { useMutation, useQueryClient } from "@tanstack/react-query";

import type {
  KdsCollectBalanceRequest,
  KdsHandoverRequest,
  KdsOrderDetailDto,
} from "@repo/shared";

import { kdsKeys } from "@/lib/kds/kds-query-keys";
import { useCurrentOutletCode } from "@/lib/kds/kds-outlet";
import {
  collectKdsOrderBalance,
  handoverKdsOrder,
} from "@/services/kds/kds.service";

import { useKdsInvalidator } from "./use-kds-invalidator";

export function useCollectKdsOrderBalance() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();
  const invalidate = useKdsInvalidator();

  return useMutation({
    mutationFn: (vars: { orderId: string; body: KdsCollectBalanceRequest }) =>
      collectKdsOrderBalance(outletCode, vars.orderId, vars.body),
    onSuccess: (detail: KdsOrderDetailDto) => {
      qc.setQueryData(kdsKeys.order(outletCode, detail.id), detail);
      invalidate();
    },
  });
}

export function useHandoverKdsOrder() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();
  const invalidate = useKdsInvalidator();

  return useMutation({
    mutationFn: (vars: { orderId: string; body?: KdsHandoverRequest }) =>
      handoverKdsOrder(outletCode, vars.orderId, vars.body ?? {}),
    onSuccess: (detail: KdsOrderDetailDto) => {
      qc.setQueryData(kdsKeys.order(outletCode, detail.id), detail);
      invalidate();
    },
  });
}
