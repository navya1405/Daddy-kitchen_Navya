import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { CustomerFeedbackSubmitRequest, Market } from "@repo/shared";

import {
  getFeedbackEligibility,
  submitFeedback,
} from "@/services/feedback.service";

export function feedbackEligibilityKey(market: Market, orderId: string) {
  return ["feedback", market, orderId] as const;
}

export function useFeedbackEligibility(options: {
  market: Market;
  orderId: string;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: feedbackEligibilityKey(options.market, options.orderId),
    queryFn: () =>
      getFeedbackEligibility({
        market: options.market,
        orderId: options.orderId,
      }),
    enabled: options.enabled ?? true,
    staleTime: 60_000,
  });
}

export function useSubmitFeedback(market: Market, orderId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CustomerFeedbackSubmitRequest) =>
      submitFeedback({ market, orderId, data }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: feedbackEligibilityKey(market, orderId),
      });
    },
  });
}
