import { apiClient } from "@/lib/api/client";
import type {
  AdminCreateOfferInput,
  AdminOfferDto,
  AdminUpdateOfferInput,
  ApiSuccess,
} from "@repo/shared";

const OFFERS_PATH = "/admin/offers";

export async function getAdminOffers(): Promise<AdminOfferDto[]> {
  const response = await apiClient.get<ApiSuccess<AdminOfferDto[]>>(OFFERS_PATH);
  return response.data.data;
}

export async function createAdminOffer(
  data: AdminCreateOfferInput,
): Promise<AdminOfferDto> {
  const response = await apiClient.post<ApiSuccess<AdminOfferDto>>(
    OFFERS_PATH,
    data,
  );
  return response.data.data;
}

export async function updateAdminOffer({
  id,
  data,
}: {
  id: string;
  data: AdminUpdateOfferInput;
}): Promise<AdminOfferDto> {
  const response = await apiClient.patch<ApiSuccess<AdminOfferDto>>(
    `${OFFERS_PATH}/${id}`,
    data,
  );
  return response.data.data;
}

export async function deleteAdminOffer(id: string): Promise<boolean> {
  await apiClient.delete(`${OFFERS_PATH}/${id}`);
  return true;
}
