import type {
  AdminCreatePreOrderTemplateInput,
  AdminCreatePreOrderTemplateItemInput,
  AdminListPreOrderTemplatesQuery,
  AdminPreOrderTemplateDto,
  AdminPublishPreOrderTemplateInput,
  AdminPublishPreOrderTemplateResultDto,
  AdminUpdatePreOrderTemplateInput,
  AdminUpdatePreOrderTemplateItemInput,
  ApiSuccess,
} from "@repo/shared";

import { apiClient } from "@/lib/api/client";

const TEMPLATES_PATH = "/admin/preorder/templates";

export async function getAdminPreOrderTemplates(
  query: AdminListPreOrderTemplatesQuery = { includeInactive: false },
): Promise<AdminPreOrderTemplateDto[]> {
  const params: Record<string, string> = {};
  if (query.kitchenId) params.kitchenId = query.kitchenId;
  if (query.includeInactive) params.includeInactive = "true";

  const response = await apiClient.get<ApiSuccess<AdminPreOrderTemplateDto[]>>(
    TEMPLATES_PATH,
    { params },
  );
  return response.data.data;
}

export async function createAdminPreOrderTemplate(
  data: AdminCreatePreOrderTemplateInput,
): Promise<AdminPreOrderTemplateDto> {
  const response = await apiClient.post<ApiSuccess<AdminPreOrderTemplateDto>>(
    TEMPLATES_PATH,
    data,
  );
  return response.data.data;
}

export async function updateAdminPreOrderTemplate({
  templateId,
  data,
}: {
  templateId: string;
  data: AdminUpdatePreOrderTemplateInput;
}): Promise<AdminPreOrderTemplateDto> {
  const response = await apiClient.patch<ApiSuccess<AdminPreOrderTemplateDto>>(
    `${TEMPLATES_PATH}/${templateId}`,
    data,
  );
  return response.data.data;
}

export async function deactivateAdminPreOrderTemplate(
  templateId: string,
): Promise<AdminPreOrderTemplateDto> {
  const response = await apiClient.delete<ApiSuccess<AdminPreOrderTemplateDto>>(
    `${TEMPLATES_PATH}/${templateId}`,
  );
  return response.data.data;
}

export async function createAdminPreOrderTemplateItem({
  templateId,
  data,
}: {
  templateId: string;
  data: AdminCreatePreOrderTemplateItemInput;
}): Promise<AdminPreOrderTemplateDto> {
  const response = await apiClient.post<ApiSuccess<AdminPreOrderTemplateDto>>(
    `${TEMPLATES_PATH}/${templateId}/items`,
    data,
  );
  return response.data.data;
}

export async function updateAdminPreOrderTemplateItem({
  templateId,
  itemId,
  data,
}: {
  templateId: string;
  itemId: string;
  data: AdminUpdatePreOrderTemplateItemInput;
}): Promise<AdminPreOrderTemplateDto> {
  const response = await apiClient.patch<ApiSuccess<AdminPreOrderTemplateDto>>(
    `${TEMPLATES_PATH}/${templateId}/items/${itemId}`,
    data,
  );
  return response.data.data;
}

export async function deactivateAdminPreOrderTemplateItem({
  templateId,
  itemId,
}: {
  templateId: string;
  itemId: string;
}): Promise<AdminPreOrderTemplateDto> {
  const response = await apiClient.delete<ApiSuccess<AdminPreOrderTemplateDto>>(
    `${TEMPLATES_PATH}/${templateId}/items/${itemId}`,
  );
  return response.data.data;
}

export async function publishAdminPreOrderTemplate({
  templateId,
  data,
}: {
  templateId: string;
  data: AdminPublishPreOrderTemplateInput;
}): Promise<AdminPublishPreOrderTemplateResultDto> {
  const response = await apiClient.post<
    ApiSuccess<AdminPublishPreOrderTemplateResultDto>
  >(`${TEMPLATES_PATH}/${templateId}/publish`, data);
  return response.data.data;
}
