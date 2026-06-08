import { apiClient } from "@/lib/api/client";
import type {
  AdminCreatePromoCodeInput,
  AdminGiftCardDetailDto,
  AdminGiftCardDto,
  AdminIssueComplimentaryGiftCardInput,
  AdminListGiftCardsQuery,
  AdminPromoCodeDto,
  AdminUpdatePromoCodeInput,
  ApiSuccess,
} from "@repo/shared";

const PROMO_PATH = "/admin/promotions/promo-codes";
const GIFT_CARD_PATH = "/admin/promotions/gift-cards";

export async function listAdminPromoCodes(): Promise<AdminPromoCodeDto[]> {
  const response =
    await apiClient.get<ApiSuccess<AdminPromoCodeDto[]>>(PROMO_PATH);
  return response.data.data;
}

export async function createAdminPromoCode(
  data: AdminCreatePromoCodeInput,
): Promise<AdminPromoCodeDto> {
  const response = await apiClient.post<ApiSuccess<AdminPromoCodeDto>>(
    PROMO_PATH,
    data,
  );
  return response.data.data;
}

export async function updateAdminPromoCode({
  id,
  data,
}: {
  id: string;
  data: AdminUpdatePromoCodeInput;
}): Promise<AdminPromoCodeDto> {
  const response = await apiClient.patch<ApiSuccess<AdminPromoCodeDto>>(
    `${PROMO_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

export async function deactivateAdminPromoCode(
  id: string,
): Promise<AdminPromoCodeDto> {
  const response = await apiClient.post<ApiSuccess<AdminPromoCodeDto>>(
    `${PROMO_PATH}/${id}/deactivate`,
  );
  return response.data.data;
}

export async function listAdminGiftCards(
  query: AdminListGiftCardsQuery = {},
): Promise<AdminGiftCardDto[]> {
  const params: Record<string, string> = {};
  if (query.scope) params.scope = query.scope;
  if (query.status) params.status = query.status;
  if (query.search) params.search = query.search;
  const response = await apiClient.get<ApiSuccess<AdminGiftCardDto[]>>(
    GIFT_CARD_PATH,
    { params },
  );
  return response.data.data;
}

export async function getAdminGiftCardDetail(
  id: string,
): Promise<AdminGiftCardDetailDto> {
  const response = await apiClient.get<ApiSuccess<AdminGiftCardDetailDto>>(
    `${GIFT_CARD_PATH}/${id}`,
  );
  return response.data.data;
}

export async function issueAdminComplimentaryGiftCard(
  data: AdminIssueComplimentaryGiftCardInput,
): Promise<AdminGiftCardDetailDto> {
  const response = await apiClient.post<ApiSuccess<AdminGiftCardDetailDto>>(
    `${GIFT_CARD_PATH}/complimentary`,
    data,
  );
  return response.data.data;
}
