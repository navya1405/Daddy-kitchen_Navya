import { apiClient } from "@/lib/api/client";
import type {
  AdminPromoCodeDto,
  AdminUpdatePromoCodeInput,
  ApiSuccess,
  SuperAdminCreatePromoCodeInput,
} from "@repo/shared";

const BASE = "/superadmin/club";

export async function listSuperAdminClubOffers(): Promise<AdminPromoCodeDto[]> {
  const response = await apiClient.get<ApiSuccess<AdminPromoCodeDto[]>>(
    `${BASE}/offers`,
  );
  return response.data.data;
}

export async function createSuperAdminClubOffer(
  data: SuperAdminCreatePromoCodeInput,
): Promise<AdminPromoCodeDto> {
  const response = await apiClient.post<ApiSuccess<AdminPromoCodeDto>>(
    `${BASE}/offers`,
    data,
  );
  return response.data.data;
}

export async function updateSuperAdminClubOffer({
  id,
  data,
}: {
  id: string;
  data: AdminUpdatePromoCodeInput;
}): Promise<AdminPromoCodeDto> {
  const response = await apiClient.patch<ApiSuccess<AdminPromoCodeDto>>(
    `${BASE}/offers/${id}`,
    data,
  );
  return response.data.data;
}

export async function deactivateSuperAdminClubOffer(
  id: string,
): Promise<AdminPromoCodeDto> {
  const response = await apiClient.post<ApiSuccess<AdminPromoCodeDto>>(
    `${BASE}/offers/${id}/deactivate`,
  );
  return response.data.data;
}
