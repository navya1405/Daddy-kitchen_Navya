import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AdminListPreOrderTemplatesQuery, Market } from "@repo/shared";

import {
  createAdminPreOrderTemplate,
  createAdminPreOrderTemplateItem,
  deactivateAdminPreOrderTemplate,
  deactivateAdminPreOrderTemplateItem,
  getAdminPreOrderTemplates,
  publishAdminPreOrderTemplate,
  updateAdminPreOrderTemplate,
  updateAdminPreOrderTemplateItem,
} from "@/services/admin/preorder-template.service";

export function adminPreOrderTemplatesKey(
  market: Market,
  query: AdminListPreOrderTemplatesQuery = { includeInactive: false },
) {
  return [
    "admin",
    "preorder-templates",
    market,
    query.kitchenId ?? "all",
    query.includeInactive ? "with-inactive" : "active",
  ] as const;
}

function invalidateTemplates(
  queryClient: ReturnType<typeof useQueryClient>,
  market: Market,
) {
  queryClient.invalidateQueries({
    queryKey: ["admin", "preorder-templates", market],
  });
}

export function useAdminPreOrderTemplates(
  market: Market,
  query: AdminListPreOrderTemplatesQuery = { includeInactive: false },
) {
  return useQuery({
    queryKey: adminPreOrderTemplatesKey(market, query),
    queryFn: () => getAdminPreOrderTemplates(query),
  });
}

export function useCreateAdminPreOrderTemplate(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminPreOrderTemplate,
    onSuccess: () => invalidateTemplates(queryClient, market),
  });
}

export function useUpdateAdminPreOrderTemplate(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminPreOrderTemplate,
    onSuccess: () => invalidateTemplates(queryClient, market),
  });
}

export function useDeactivateAdminPreOrderTemplate(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateAdminPreOrderTemplate,
    onSuccess: () => invalidateTemplates(queryClient, market),
  });
}

export function useCreateAdminPreOrderTemplateItem(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminPreOrderTemplateItem,
    onSuccess: () => {
      invalidateTemplates(queryClient, market);
      // Adding an item can flip its catalog flags (preorder/preorder-only),
      // so refresh the menu-item lists the pickers read from.
      queryClient.invalidateQueries({
        queryKey: ["admin", "menu-items", market],
      });
    },
  });
}

export function useUpdateAdminPreOrderTemplateItem(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminPreOrderTemplateItem,
    onSuccess: () => invalidateTemplates(queryClient, market),
  });
}

export function useDeactivateAdminPreOrderTemplateItem(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateAdminPreOrderTemplateItem,
    onSuccess: () => invalidateTemplates(queryClient, market),
  });
}

export function usePublishAdminPreOrderTemplate(market: Market) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: publishAdminPreOrderTemplate,
    onSuccess: () => {
      invalidateTemplates(queryClient, market);
      // Publishing creates slots; refresh the slot views too.
      queryClient.invalidateQueries({
        queryKey: ["admin", "preorder-slots", market],
      });
    },
  });
}
