import type {
  AdminCreatePreOrderSlotInput,
  AdminCreatePreOrderSlotItemInput,
  AdminListPreOrderSlotsQuery,
  AdminPreOrderDashboardDto,
  AdminPreOrderDashboardQuery,
  AdminPreOrderSlotDto,
  AdminUpdatePreOrderSlotInput,
  AdminUpdatePreOrderSlotItemInput,
  ApiSuccess,
} from "@repo/shared";

import { apiClient } from "@/lib/api/client";

const PREORDER_SLOTS_PATH = "/admin/preorder/slots";
const PREORDER_DASHBOARD_PATH = "/admin/preorder/dashboard";

export async function getAdminPreOrderDashboard(
  query: AdminPreOrderDashboardQuery = {},
): Promise<AdminPreOrderDashboardDto> {
  const params: Record<string, string> = {};
  if (query.kitchenId) params.kitchenId = query.kitchenId;
  if (query.limit != null) params.limit = query.limit.toString();

  const response = await apiClient.get<ApiSuccess<AdminPreOrderDashboardDto>>(
    PREORDER_DASHBOARD_PATH,
    { params },
  );
  return response.data.data;
}

export async function getAdminPreOrderSlots(
  query: AdminListPreOrderSlotsQuery = { includeInactive: false },
): Promise<AdminPreOrderSlotDto[]> {
  const params: Record<string, string> = {};
  if (query.kitchenId) params.kitchenId = query.kitchenId;
  if (query.date) params.date = query.date;
  if (query.includeInactive) params.includeInactive = "true";

  const response = await apiClient.get<ApiSuccess<AdminPreOrderSlotDto[]>>(
    PREORDER_SLOTS_PATH,
    { params },
  );
  return response.data.data;
}

export async function createAdminPreOrderSlot(
  data: AdminCreatePreOrderSlotInput,
): Promise<AdminPreOrderSlotDto> {
  const response = await apiClient.post<ApiSuccess<AdminPreOrderSlotDto>>(
    PREORDER_SLOTS_PATH,
    data,
  );
  return response.data.data;
}

export async function updateAdminPreOrderSlot({
  slotId,
  data,
}: {
  slotId: string;
  data: AdminUpdatePreOrderSlotInput;
}): Promise<AdminPreOrderSlotDto> {
  const response = await apiClient.patch<ApiSuccess<AdminPreOrderSlotDto>>(
    `${PREORDER_SLOTS_PATH}/${slotId}`,
    data,
  );
  return response.data.data;
}

export async function deactivateAdminPreOrderSlot(
  slotId: string,
): Promise<AdminPreOrderSlotDto> {
  const response = await apiClient.delete<ApiSuccess<AdminPreOrderSlotDto>>(
    `${PREORDER_SLOTS_PATH}/${slotId}`,
  );
  return response.data.data;
}

export async function createAdminPreOrderSlotItem({
  slotId,
  data,
}: {
  slotId: string;
  data: AdminCreatePreOrderSlotItemInput;
}): Promise<AdminPreOrderSlotDto> {
  const response = await apiClient.post<ApiSuccess<AdminPreOrderSlotDto>>(
    `${PREORDER_SLOTS_PATH}/${slotId}/items`,
    data,
  );
  return response.data.data;
}

export async function updateAdminPreOrderSlotItem({
  slotId,
  itemId,
  data,
}: {
  slotId: string;
  itemId: string;
  data: AdminUpdatePreOrderSlotItemInput;
}): Promise<AdminPreOrderSlotDto> {
  const response = await apiClient.patch<ApiSuccess<AdminPreOrderSlotDto>>(
    `${PREORDER_SLOTS_PATH}/${slotId}/items/${itemId}`,
    data,
  );
  return response.data.data;
}

export async function deactivateAdminPreOrderSlotItem({
  slotId,
  itemId,
}: {
  slotId: string;
  itemId: string;
}): Promise<AdminPreOrderSlotDto> {
  const response = await apiClient.delete<ApiSuccess<AdminPreOrderSlotDto>>(
    `${PREORDER_SLOTS_PATH}/${slotId}/items/${itemId}`,
  );
  return response.data.data;
}
