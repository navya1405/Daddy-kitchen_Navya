import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AdminFeedbackListQuery, Market } from "@repo/shared";

import {
  getAdminFeedbackItemDetail,
  listAdminFeedback,
  replyToAdminFeedback,
  setAdminFeedbackHidden,
} from "@/services/admin/feedback.service";

export function adminFeedbackKey(
  market: Market,
  query: AdminFeedbackListQuery,
) {
  return ["admin", "feedback", market, query] as const;
}

export function adminFeedbackItemKey(market: Market, menuItemId: string) {
  return ["admin", "feedback", market, "item", menuItemId] as const;
}

export function useAdminFeedback(market: Market, query: AdminFeedbackListQuery) {
  return useQuery({
    queryKey: adminFeedbackKey(market, query),
    queryFn: () => listAdminFeedback(query),
    placeholderData: (previous) => previous,
  });
}

export function useReplyToAdminFeedback(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: replyToAdminFeedback,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin", "feedback", market],
      });
      // Reply clears a pending review, so refresh the dashboard KPI too.
      queryClient.invalidateQueries({
        queryKey: ["admin", "dashboard", "summary", market],
      });
    },
  });
}

export function useSetAdminFeedbackHidden(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setAdminFeedbackHidden,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin", "feedback", market],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin", "dashboard", "summary", market],
      });
    },
  });
}

export function useAdminFeedbackItemDetail(
  market: Market,
  menuItemId: string | null,
) {
  return useQuery({
    queryKey: adminFeedbackItemKey(market, menuItemId ?? "none"),
    queryFn: () => getAdminFeedbackItemDetail(menuItemId as string),
    enabled: Boolean(menuItemId),
  });
}
