import { apiClient } from "@/lib/api/client";
import type {
  AdminGiftCardDetailDto,
  AdminGiftCardDto,
  AdminListGiftCardsQuery,
  AdminPromoCodeDto,
  AdminUpdatePromoCodeInput,
  ApiSuccess,
  SuperAdminCreatePromoCodeInput,
  SuperAdminGiftCardDenominationConfigDto,
  SuperAdminGiftCardReportDto,
  SuperAdminIssueComplimentaryGiftCardInput,
  SuperAdminPromoCodeDetailDto,
  SuperAdminPromoReportDto,
  SuperAdminPromotionsOverviewDto,
  SuperAdminUpdateGiftCardDenominationConfigInput,
} from "@repo/shared";

const BASE = "/superadmin/promotions";

export async function getSuperAdminPromotionsOverview(): Promise<SuperAdminPromotionsOverviewDto> {
  const response =
    await apiClient.get<ApiSuccess<SuperAdminPromotionsOverviewDto>>(BASE);
  return response.data.data;
}

export async function listSuperAdminPromoCodes(): Promise<AdminPromoCodeDto[]> {
  const response = await apiClient.get<ApiSuccess<AdminPromoCodeDto[]>>(
    `${BASE}/promo-codes`,
  );
  return response.data.data;
}

export async function createSuperAdminPromoCode(
  data: SuperAdminCreatePromoCodeInput,
): Promise<AdminPromoCodeDto> {
  const response = await apiClient.post<ApiSuccess<AdminPromoCodeDto>>(
    `${BASE}/promo-codes`,
    data,
  );
  return response.data.data;
}

export async function getSuperAdminPromoCodeDetail(
  id: string,
): Promise<SuperAdminPromoCodeDetailDto> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminPromoCodeDetailDto>
  >(`${BASE}/promo-codes/${id}`);
  return response.data.data;
}

export async function updateSuperAdminPromoCode({
  id,
  data,
}: {
  id: string;
  data: AdminUpdatePromoCodeInput;
}): Promise<AdminPromoCodeDto> {
  const response = await apiClient.patch<ApiSuccess<AdminPromoCodeDto>>(
    `${BASE}/promo-codes/${id}`,
    data,
  );
  return response.data.data;
}

export async function deactivateSuperAdminPromoCode(
  id: string,
): Promise<AdminPromoCodeDto> {
  const response = await apiClient.post<ApiSuccess<AdminPromoCodeDto>>(
    `${BASE}/promo-codes/${id}/deactivate`,
  );
  return response.data.data;
}

export async function listSuperAdminGiftCards(
  query: AdminListGiftCardsQuery = {},
): Promise<AdminGiftCardDto[]> {
  const params: Record<string, string> = {};
  if (query.scope) params.scope = query.scope;
  if (query.status) params.status = query.status;
  if (query.search) params.search = query.search;
  const response = await apiClient.get<ApiSuccess<AdminGiftCardDto[]>>(
    `${BASE}/gift-cards`,
    { params },
  );
  return response.data.data;
}

export async function getSuperAdminGiftCardDetail(
  id: string,
): Promise<AdminGiftCardDetailDto> {
  const response = await apiClient.get<ApiSuccess<AdminGiftCardDetailDto>>(
    `${BASE}/gift-cards/${id}`,
  );
  return response.data.data;
}

export async function issueSuperAdminComplimentaryGiftCard(
  data: SuperAdminIssueComplimentaryGiftCardInput,
): Promise<AdminGiftCardDetailDto> {
  const response = await apiClient.post<ApiSuccess<AdminGiftCardDetailDto>>(
    `${BASE}/gift-cards/complimentary`,
    data,
  );
  return response.data.data;
}

export async function getSuperAdminPromoReports(): Promise<SuperAdminPromoReportDto> {
  const response = await apiClient.get<ApiSuccess<SuperAdminPromoReportDto>>(
    `${BASE}/reports/promo-codes`,
  );
  return response.data.data;
}

export async function getSuperAdminGiftCardReports(): Promise<SuperAdminGiftCardReportDto> {
  const response = await apiClient.get<ApiSuccess<SuperAdminGiftCardReportDto>>(
    `${BASE}/reports/gift-cards`,
  );
  return response.data.data;
}

export async function listSuperAdminGiftCardDenominationConfigs(): Promise<
  SuperAdminGiftCardDenominationConfigDto[]
> {
  const response = await apiClient.get<
    ApiSuccess<SuperAdminGiftCardDenominationConfigDto[]>
  >(`${BASE}/gift-card-denominations`);
  return response.data.data;
}

export async function updateSuperAdminGiftCardDenominationConfig(
  data: SuperAdminUpdateGiftCardDenominationConfigInput,
): Promise<SuperAdminGiftCardDenominationConfigDto> {
  const response = await apiClient.put<
    ApiSuccess<SuperAdminGiftCardDenominationConfigDto>
  >(`${BASE}/gift-card-denominations`, data);
  return response.data.data;
}
