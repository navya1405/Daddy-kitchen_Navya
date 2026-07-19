import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Market } from "@repo/shared";

import {
  getAdminOutletAvailability,
  updateAdminOutletAvailability,
} from "@/services/admin/outlet-availability.service";

export const adminOutletAvailabilityKey = (market: Market) =>
  ["admin", "outlet-availability", market] as const;

export function useAdminOutletAvailability(market: Market) {
  return useQuery({
    queryKey: adminOutletAvailabilityKey(market),
    queryFn: getAdminOutletAvailability,
  });
}

export function useUpdateAdminOutletAvailability(market: Market) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: updateAdminOutletAvailability,
    onSuccess: (data) => client.setQueryData(adminOutletAvailabilityKey(market), data),
  });
}
