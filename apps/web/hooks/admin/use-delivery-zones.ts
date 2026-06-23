import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Market } from "@repo/shared";

import {
  bulkCreatePostalDeliveryZones,
  createAdminDeliveryZone,
  deleteAdminDeliveryZone,
  getAdminDeliveryZones,
  updateAdminDeliveryZone,
} from "@/services/admin/delivery-zones.service";

export function adminDeliveryZonesKey(market: Market) {
  return ["admin", "delivery-zones", market] as const;
}

export function useAdminDeliveryZones(market: Market) {
  return useQuery({
    queryKey: adminDeliveryZonesKey(market),
    queryFn: getAdminDeliveryZones,
  });
}

export function useCreateAdminDeliveryZone(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminDeliveryZone,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminDeliveryZonesKey(market) });
    },
  });
}

export function useBulkCreatePostalDeliveryZones(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bulkCreatePostalDeliveryZones,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminDeliveryZonesKey(market) });
    },
  });
}

export function useUpdateAdminDeliveryZone(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminDeliveryZone,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminDeliveryZonesKey(market) });
    },
  });
}

export function useDeleteAdminDeliveryZone(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAdminDeliveryZone,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminDeliveryZonesKey(market) });
    },
  });
}
