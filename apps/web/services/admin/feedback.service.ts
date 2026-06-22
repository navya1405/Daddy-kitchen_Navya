import { apiClient } from "@/lib/api/client";
import type {
  AdminFeedbackItemDetailDto,
  AdminFeedbackListDto,
  AdminFeedbackListItemDto,
  AdminFeedbackListQuery,
  AdminFeedbackReplyRequest,
  ApiSuccess,
} from "@repo/shared";

const FEEDBACK_PATH = "/admin/feedback";

export async function listAdminFeedback(
  query: AdminFeedbackListQuery,
): Promise<AdminFeedbackListDto> {
  const params: Record<string, string | number> = {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  };
  if (query.search) params.search = query.search;

  const response = await apiClient.get<ApiSuccess<AdminFeedbackListDto>>(
    FEEDBACK_PATH,
    { params },
  );
  return response.data.data;
}

export async function replyToAdminFeedback({
  id,
  data,
}: {
  id: string;
  data: AdminFeedbackReplyRequest;
}): Promise<AdminFeedbackListItemDto> {
  const response = await apiClient.post<ApiSuccess<AdminFeedbackListItemDto>>(
    `${FEEDBACK_PATH}/${id}/reply`,
    data,
  );
  return response.data.data;
}

export async function setAdminFeedbackHidden({
  id,
  hidden,
}: {
  id: string;
  hidden: boolean;
}): Promise<AdminFeedbackListItemDto> {
  const action = hidden ? "hide" : "unhide";
  const response = await apiClient.post<ApiSuccess<AdminFeedbackListItemDto>>(
    `${FEEDBACK_PATH}/${id}/${action}`,
  );
  return response.data.data;
}

export async function getAdminFeedbackItemDetail(
  menuItemId: string,
): Promise<AdminFeedbackItemDetailDto> {
  const response = await apiClient.get<
    ApiSuccess<AdminFeedbackItemDetailDto>
  >(`${FEEDBACK_PATH}/items/${menuItemId}`);
  return response.data.data;
}
